from parser import parse
from transform import convert
def solve(payload):
    result = []
    for text in payload:
        try:
            result.append(convert(parse(text)))
        except ValueError as error:
            result.append({"error": str(error)})
    return result