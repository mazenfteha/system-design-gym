from uuid import UUID


def notify(role: str, user_id: UUID, message: str) -> None:
    """Stand-in for a real provider. Call it only after the transaction commits."""
    print(f"[NOTIFY] {role} {user_id}: {message}")
