export function translateAuthError(message = ""): string {
  if (/invalid login/i.test(message)) return "E-mail ou senha incorretos.";
  if (/already registered|already been registered/i.test(message)) {
    return "Este e-mail já está cadastrado.";
  }
  if (/email not confirmed/i.test(message)) return "Confirme seu e-mail antes de entrar.";
  if (/rate limit|too many/i.test(message)) {
    return "Muitas tentativas. Aguarde um pouco e tente de novo.";
  }
  if (/password/i.test(message) && /least|short|weak/i.test(message)) {
    return "A senha é muito fraca (mínimo 8 caracteres).";
  }
  if (/failed to fetch|network/i.test(message)) {
    return "Sem conexão com o servidor. Tente novamente em instantes.";
  }
  return message || "Não foi possível concluir. Tente novamente.";
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}
