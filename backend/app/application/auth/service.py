"""Celina 1 - Autentifikacija

TODO:
  register(data), login(email, password) -> token, logout(jti, exp)
  Redis: 3 neuspesna pokusaja -> blokada 15 min; odjava -> crna lista do isteka tokena
  Token pravi sa: create_access_token(identity=str(user.id), additional_claims={'role': user.role})
"""
