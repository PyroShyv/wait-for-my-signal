import { describe, expect, it } from "vitest";
import { isValidEmail, translateAuthError } from "@/lib/auth-errors";

describe("e-mail check", () => {
  it("accepts a normal address, with spaces around it", () => {
    expect(isValidEmail("  ana@exemplo.com ")).toBe(true);
  });

  it("refuses addresses missing a part", () => {
    expect(isValidEmail("ana@exemplo")).toBe(false);
    expect(isValidEmail("ana exemplo.com")).toBe(false);
    expect(isValidEmail("")).toBe(false);
  });
});

describe("sign-in messages", () => {
  it("explains common failures in Portuguese", () => {
    expect(translateAuthError("Invalid login credentials")).toBe("E-mail ou senha incorretos.");
    expect(translateAuthError("User already registered")).toBe("Este e-mail já está cadastrado.");
    expect(translateAuthError("Email not confirmed")).toBe("Confirme seu e-mail antes de entrar.");
  });

  it("falls back to a generic message when there is none", () => {
    expect(translateAuthError("")).toBe("Não foi possível concluir. Tente novamente.");
  });
});
