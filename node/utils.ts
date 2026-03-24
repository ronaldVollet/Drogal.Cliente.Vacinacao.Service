import jwt from "jsonwebtoken";
import { Usuario } from "./repository";

export const decodeJWT = (token:string) => {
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
}

export const generateToken = (usuario: Usuario): string => {
  const now = Math.floor(Date.now() / 1000);

  if(!usuario){
    return ""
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
    exp: now + (60 * 60 * 24 * 365), // 1 ano
    iss: "https://apiacessoaws.drogal.com.br/",
    aud: "https://apiacessoaws.drogal.com.br/"
  };

  return jwt.sign(payload, "f47ac10b-58cc-4372-a567-0e02b2c3d479");
};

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
