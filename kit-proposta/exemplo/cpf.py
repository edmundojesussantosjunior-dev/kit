"""Formata CPF: 11 dígitos -> 000.000.000-00."""


def formatar_cpf(texto):
    """Aceita dígitos com ou sem pontuação; recusa o resto com ValueError."""
    if not isinstance(texto, str):
        raise ValueError("CPF deve ser texto")
    digitos = "".join(c for c in texto if c.isdigit())
    if len(digitos) != 11 or any(c not in "0123456789.- " for c in texto):
        raise ValueError("CPF deve ter 11 dígitos")
    return f"{digitos[:3]}.{digitos[3:6]}.{digitos[6:9]}-{digitos[9:]}"
