export class CodeFileBaselines {
  private readonly signatures = new Map<string, string>()

  observeRead(path: string, signature: string, dirty: boolean): void {
    // A conflict comparison can read newer disk bytes while the editor still holds an older draft.
    if (!dirty) {
      this.signatures.set(path, signature)
    }
  }

  forWrite(path: string): string {
    const signature = this.signatures.get(path)
    if (!signature) {
      throw new Error('Open the existing file before saving it in Code mode.')
    }
    return signature
  }

  didWrite(path: string, signature: string): void {
    this.signatures.set(path, signature)
  }
}
