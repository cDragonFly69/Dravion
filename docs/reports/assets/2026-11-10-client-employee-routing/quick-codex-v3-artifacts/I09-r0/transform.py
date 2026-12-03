from decimal import Decimal, InvalidOperation


def convert(rows):
    result = []
    for row in rows:
        try:
            amount = Decimal(row["amount"])
        except InvalidOperation:
            raise ValueError("invalid_amount") from None

        if not amount.is_finite():
            raise ValueError("invalid_amount")
        sign, digits, exponent = amount.as_tuple()
        if exponent < -2:
            raise ValueError("invalid_amount")

        cents = 0
        for digit in digits:
            cents = cents * 10 + digit
        if cents:
            cents *= 10 ** (exponent + 2)
        if sign:
            cents = -cents
        result.append({"id": row["id"], "cents": cents})
    return result
