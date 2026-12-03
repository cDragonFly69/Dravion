import Foundation
import RelayCore

private final class NoSecrets: RelaySecretStorage {
    func read(_ id: String) throws -> String? { nil }
    func write(_ value: String?, for id: String) throws { throw RelayError.invalid("Probe does not store credentials.") }
}

// Isolated measurement, not a timing assertion. Link against the current RelayCore debug build.
@main enum HistoryProbe {
    @MainActor static func main() async throws {
        let root = FileManager.default.temporaryDirectory.appendingPathComponent("dravion-history-probe-" + UUID().uuidString)
        defer { try? FileManager.default.removeItem(at: root) }
        let store = try RelayStore(directory: root, secrets: NoSecrets())
        let project = RelayProject(id: "probe", name: "Synthetic history", path: root.path, testCommand: "true")
        try store.saveProject(project)
        let input = RelayRunInput(title: "Synthetic history", goal: "No model calls", projectID: project.id,
                                  plannerID: "architect", executorIDs: ["engineer"], testerID: "tester", reviewerID: "reviewer")
        var run = RelayRun(input: input, project: project, roles: store.state.roles, connections: store.state.connections)
        run.status = .succeeded
        try store.addRun(run)
        let encoder = RelayJSON.encoder()
        var data = Data()
        for index in 0..<10_000 {
            data.append(try encoder.encode(RelayEvent(runID: run.id, kind: .text, message: "Synthetic event \(index)", roleID: "engineer")))
            data.append(0x0A)
        }
        try data.write(to: root.appendingPathComponent("events/\(run.id).jsonl"))
        let clock = ContinuousClock()
        let started = clock.now
        var readerEntered = false
        let reader = Task {
            readerEntered = true
            return try await store.loadFullEventHistory(run.id)
        }
        while !readerEntered { await Task.yield() }
        let mainActorCheckpoint = started.duration(to: clock.now)
        let events = try await reader.value
        let elapsed = started.duration(to: clock.now)
        let cachedAt = clock.now
        let cached = try await store.loadFullEventHistory(run.id)
        let cachedElapsed = cachedAt.duration(to: clock.now)
        guard events.count == 10_000, cached == events else { throw RelayError.invalid("Incomplete history") }

        // Previous strategy: a decoder for each row and a formatter for each date field.
        let legacyAt = clock.now
        let legacy = try data.split(separator: 0x0A).map { row in
            let decoder = JSONDecoder()
            decoder.dateDecodingStrategy = .custom { input in
                let value = try input.singleValueContainer().decode(String.self)
                let formatter = ISO8601DateFormatter()
                formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
                if let date = formatter.date(from: value) { return date }
                formatter.formatOptions = [.withInternetDateTime]
                guard let date = formatter.date(from: value) else { throw RelayError.invalid("Invalid date") }
                return date
            }
            return try decoder.decode(RelayEvent.self, from: Data(row))
        }
        let legacyElapsed = legacyAt.duration(to: clock.now)
        guard legacy == events else { throw RelayError.invalid("Decoder results differ") }
        func ms(_ value: Duration) -> Double {
            Double(value.components.seconds) * 1000 + Double(value.components.attoseconds) / 1e15
        }
        let result: [String: Any] = ["events": events.count, "bytes": data.count,
            "backgroundLoadMs": ms(elapsed), "mainActorCheckpointMs": ms(mainActorCheckpoint),
            "cachedLoadMs": ms(cachedElapsed), "legacyDecodeMs": ms(legacyElapsed),
            "sameDecodedEvents": legacy == events,
            "scope": "Synthetic event history only; not end-to-end click latency"]
        print(String(decoding: try JSONSerialization.data(withJSONObject: result, options: [.prettyPrinted, .sortedKeys]), as: UTF8.self))
    }
}
