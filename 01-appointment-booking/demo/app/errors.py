HTTP_STATUS = {
    # From 03-api-design.md
    "SLOT_TAKEN": 409,
    "SLOT_BLOCKED": 409,
    "SLOT_IN_PAST": 409,
    "SLOT_BOOKED": 409,
    "SLOT_NOT_FOUND": 404,
    "BOOKING_NOT_FOUND": 404,
    # Not in the docs: no valid token, or the wrong role for the endpoint
    "UNAUTHENTICATED": 401,
    "FORBIDDEN": 403,
}


class AppError(Exception):
    """Raise AppError("SLOT_TAKEN") and the API answers 409 {"code": "SLOT_TAKEN"}."""

    def __init__(self, code: str):
        super().__init__(code)
        self.code = code
        self.http_status = HTTP_STATUS[code]
