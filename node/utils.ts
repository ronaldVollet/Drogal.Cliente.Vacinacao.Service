import jwt from "jsonwebtoken";
import { Usuario } from "./types/model";

/**
 * @description
 * Decodifica um token JWT sem validar a assinatura.
 * 
 * Regras:
 * - Verifica se o token possui 3 partes (header, payload, signature)
 * - Faz decodificação base64 do payload
 * - Retorna o payload como objeto JSON
 * 
 * @param token Token JWT a ser decodificado
 * @returns Objeto representando o payload do token
 * @throws Erro caso o token não seja válido
 */
export const decodeJWT = (token: string) => {
  const parts = token.split('.');

  if (parts.length !== 3) {
    throw new Error('Token JWT inválido');
  }

  const payload = parts[1];

  let base64Url = payload.replace(/-/g, '+').replace(/_/g, '/');
  const padding = base64Url.length % 4;
  if (padding) {
    base64Url += '='.repeat(4 - padding);
  }

  const decodedPayload = atob(base64Url);
  return JSON.parse(decodedPayload);
};

/**
 * @description
 * Gera um token JWT para um usuário autenticado.
 * 
 * Regras:
 * - Define payload com informações do usuário e metadados
 * - Expiração: 1 ano a partir do momento da geração
 * - Utiliza secret fixa (em produção, usar variável de ambiente)
 * 
 * @param usuario Objeto Usuario para o qual o token será gerado
 * @returns Token JWT assinado ou string vazia se usuário inválido
 */
export const generateToken = (usuario: Usuario): string => {
  const now = Math.floor(Date.now() / 1000);

  if (!usuario) {
    return "";
  }

  const payload = {
    codigo: String(usuario.codigousuario),
    usuario: usuario.nome,
    cargo: usuario.cargo || "",
    perfil: String(usuario.nivelacesso || "1"),
    DecricaoPerfil: "ADMINISTRADOR",
    Versao: "2",
    DataUltimaAlteracao: usuario.dataultimaalteracao || "",
    DataHoraServer: new Date().toLocaleString("pt-BR"),
    CodigoSetor: String(usuario.codigosetor || ""),
    DescricaoSetor: usuario.descricaosetor || "",
    nbf: now,
    iat: now,
    exp: now + 60 * 60 * 24 * 365, // 1 ano
    iss: "https://apiacessoaws.drogal.com.br/",
    aud: "https://apiacessoaws.drogal.com.br/"
  };

  return jwt.sign(payload, "f47ac10b-58cc-4372-a567-0e02b2c3d479");
};

/**
 * @description
 * Converte um texto em "slug" válido para URLs.
 * 
 * Regras:
 * - Remove acentuação e caracteres especiais
 * - Substitui espaços por hífens
 * - Converte tudo para minúsculas
 * - Remove extensão de arquivos
 * 
 * @param text Texto a ser transformado em slug
 * @returns Slug válido
 */
function slugify(text: string) {
  // Remove a extensão do arquivo (tudo após o último ponto)
  const withoutExtension = text.replace(/\.[^/.]+$/, '');

  return withoutExtension
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export default slugify;

export interface DrogalToken {
  codigo: string
  usuario: string
  cargo: string
  perfil: string
  DecricaoPerfil: string
  Versao: string
  DataUltimaAlteracao: string
  DataHoraServer: string
  CodigoSetor: string
  DescricaoSetor: string
  nbf: number
  exp: number
  iat: number
  iss: string
  aud: string
}

export const getIdentityFromRequest = (req: any): DrogalToken | null => {

  const authorization = req.headers.authorization;

  if (!authorization) {
    return null;
  }

  const identity: DrogalToken = decodeJWT(authorization.split(' ')[1])

  return identity

}

/**
 * Gera uma string de data formatada para nomes de tabelas ou arquivos (Ex: 20260408085052)
 * Formato: YYYYMMDDHHmmss
 */
export const getFormattedDateForBackup = (): string => {
  return new Date().toISOString()
    .replace(/[-:T]/g, '') // Remove hífens, dois-pontos e o 'T'
    .split('.')[0]         // Remove os milissegundos
    .substring(0, 14);     // Retorna YYYYMMDDHHmmss
};

/**
 * Gera o timestamp atual no formato ISO Local (America/Sao_Paulo) sem o 'Z'.
 * Resultado: "2026-04-08T15:58:10"
 */
export const generateNowISOLocal = (): string => {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Sao_Paulo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
    .format(new Date())
    .replace(' ', 'T');
};