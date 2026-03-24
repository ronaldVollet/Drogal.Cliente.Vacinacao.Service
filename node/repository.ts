import { Database, open } from "sqlite";
import sqlite3 from "sqlite3";
import { VacinacaoDTO } from "./types";

/**
 * Tipos das entidades
 */
export interface Farmaceutico {
  FC_Codigo: number;
  FC_Nome: string;
  FC_CRF: string;
}

export interface Vacinacao {
  VC_Id: number;
  VC_Paciente: string;
  VC_Cpf: string;
  VC_DataNascimento: string;
  VC_Tipo: string;
  VC_Titular: string | null;
  VC_Matricula: number | null;
  VC_Confirmacao: number | null; // 0 | 1
  VC_DataHoraConfirmacao: string | null;
  VC_Farmaceutico: string | null;
  VC_CRF: string | null;
  VC_Vacina: string | null;
  VC_DoseAplicada: string | null;
  VC_NumeroLote: string | null;
  VC_Fabricante: string | null;
  VC_Empresa: string | null;
  VC_DrogalCNPJ: string | null;
  VC_UsuarioLogado: string | null;
  VC_Cancelado: number | null; // 0 | 1
  VC_DataHoraCancelamento: string | null;
  VC_Situacao: string;
  VC_DataSituacao: string | null;
  VC_ProfissionalSaude: number | null; // 0 | 1
  VC_Gestante: number | null; // 0 | 1
}

export interface Usuario {
  codigousuario: number;
  nome: string;
  senha: string;
  nivelacesso: number;
  situacao: string;
  codigofuncionario: number;
  dataultimoacesso: string;
  dataultimaalteracaosenha: string;
  codigocracha: number;
  codigovendedorunico: number;
  cpf: string;
  codigocargo: number;
  cargo: string;
  codigosetor: number;
  descricaosetor: string;
  email: string;
  filiallotacao: number;
  dataadmissao: string;
  datarescisao: string;
  codigoresponsavel: number;
  dataultimaalteracao: string;
  token: string;
}


/**
 * Singleton de conexão
 */
let dbInstance: Database | null = null;

const getConnection = async (): Promise<Database> => {
  if (!dbInstance) {
    dbInstance = await open({
      filename: "./database.sqlite",
      driver: sqlite3.Database
    });
  }

  return dbInstance;
};

/**
 * Repository em objeto literal
 */
export const __REPOSITORY__ = {
  /**
   * Busca todos os farmacêuticos
   */
  async getFarmaceuticos(): Promise<Farmaceutico[]> {
    const db = await getConnection();

    const query = `
      SELECT 
        fc.FC_Codigo,
        fc.FC_Nome,
        fc.FC_CRF
      FROM FarmaceuticoCaterpillar fc
    `;

    return db.all<Farmaceutico[]>(query);
  },

  /**
   * Busca vacinações ativas
   */
  async getVacinacoes(): Promise<Vacinacao[]> {
    const db = await getConnection();

    const query = `
      SELECT 
        vc.VC_Id,
        vc.VC_Paciente,
        vc.VC_Cpf,
        vc.VC_DataNascimento,
        vc.VC_Tipo,
        vc.VC_Titular,
        vc.VC_Matricula,
        vc.VC_Confirmacao,
        vc.VC_DataHoraConfirmacao,
        vc.VC_Farmaceutico,
        vc.VC_CRF,
        vc.VC_Vacina,
        vc.VC_DoseAplicada,
        vc.VC_NumeroLote,
        vc.VC_Fabricante,
        vc.VC_Empresa,
        vc.VC_DrogalCNPJ,
        vc.VC_UsuarioLogado,
        vc.VC_Situacao,
        vc.VC_ProfissionalSaude,
        vc.VC_Gestante
      FROM VacinacaoCaterpillar vc
      WHERE VC_Id > 0
        AND IFNULL(VC_Situacao, 'I') = 'A'
      ORDER BY VC_Paciente ASC
    `;

    return db.all<Vacinacao[]>(query);
  },

  /**
   * Busca usuário por código
   */
  async getUsuarioByCPFLogin(
    cpf: string,
    senha: string
  ): Promise<Usuario | undefined> {
    const db = await getConnection();

    const query = `
      SELECT 
        codigousuario,
        nome,
        senha,
        nivelacesso,
        situacao,
        codigofuncionario,
        dataultimoacesso,
        dataultimaalteracaosenha,
        codigocracha,
        codigovendedorunico,
        cpf,
        codigocargo,
        cargo,
        codigosetor,
        descricaosetor,
        email,
        filiallotacao,
        dataadmissao,
        datarescisao,
        codigoresponsavel,
        dataultimaalteracao,
        token
      FROM Usuario
      WHERE TRIM(cpf) = ?
        AND TRIM(senha) = ?
    `;

    return db.get<Usuario>(query, [cpf, senha.toUpperCase()]);
    
  },

  /**
   * Atualiza a vacinação
   */
  async atualizarDadosVacinacao(vacinacao: VacinacaoDTO): Promise<boolean> {
    const db = await getConnection();

    try {

      if (vacinacao.Confirmacao) {
        vacinacao.DataHoraConfirmacao = new Date().toISOString();
      }

      if (vacinacao.Cancelado) {
        vacinacao.DataHoraCancelamento = new Date().toISOString();
        vacinacao.Confirmacao = false;
      }

      const query = `
        UPDATE VacinacaoCaterpillar
        SET 
          VC_Confirmacao = ?,
          VC_DataHoraConfirmacao = ?,
          VC_Farmaceutico = ?,
          VC_CRF = ?,
          VC_UsuarioLogado = ?,
          VC_Cancelado = ?,
          VC_DataHoraCancelamento = ?,
          VC_DoseAplicada = ?,
          VC_ProfissionalSaude = ?,
          VC_Gestante = ?
        WHERE VC_Id = ?
      `;

      const params = [
        vacinacao.Confirmacao ? 1 : 0,
        vacinacao.DataHoraConfirmacao ?? null,
        vacinacao.Farmaceutico ?? null,
        vacinacao.CRF ?? null,
        vacinacao.UsuarioLogado ?? null,
        vacinacao.Cancelado ? 1 : 0,
        vacinacao.DataHoraCancelamento ?? null,
        vacinacao.DoseAplicada ?? null,
        vacinacao.ProfissionalSaude ? 1 : 0,
        vacinacao.Gestante ? 1 : 0,
        vacinacao.Id
      ];

      const result = await db.run(query, params);

      return result.changes > 0;

    } catch (error: any) {
      console.error("Erro ao atualizar vacinação:", error.message);
      return false;
    }

  },

  /**
   * Cria um novo registro de vacinação
   */
  async incluirDadosVacinacao(vacinacao: any): Promise<boolean> {

    const db = await getConnection();

    try {
      // 🧠 Regra de negócio (igual C#)
      if (vacinacao.Confirmacao) {
        vacinacao.DataHoraConfirmacao = new Date().toISOString();
      }

      const query = `
        INSERT INTO VacinacaoCaterpillar (
          VC_Paciente,
          VC_Cpf,
          VC_DataNascimento,
          VC_Tipo,
          VC_Titular,
          VC_Matricula,
          VC_Confirmacao,
          VC_DataHoraConfirmacao,
          VC_Farmaceutico,
          VC_CRF,
          VC_Vacina,
          VC_DoseAplicada,
          VC_NumeroLote,
          VC_Fabricante,
          VC_Empresa,
          VC_DrogalCNPJ,
          VC_UsuarioLogado,
          VC_ProfissionalSaude,
          VC_Gestante
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      const params = [
        vacinacao.Paciente,
        vacinacao.Cpf,
        vacinacao.DataNascimento,
        vacinacao.Tipo,
        vacinacao.Titular ?? null,
        vacinacao.Matricula ?? null,
        vacinacao.Confirmacao ? 1 : 0,
        vacinacao.DataHoraConfirmacao ?? null,
        vacinacao.Farmaceutico ?? null,
        vacinacao.CRF ?? null,
        vacinacao.Vacina ?? null,
        vacinacao.DoseAplicada ?? null,
        vacinacao.NumeroLote ?? null,
        vacinacao.Fabricante ?? null,
        vacinacao.Empresa ?? null,
        vacinacao.DrogalCNPJ ?? null,
        vacinacao.UsuarioLogado ?? null,
        vacinacao.ProfissionalSaude ? 1 : 0,
        vacinacao.Gestante ? 1 : 0
      ];

      const result = await db.run(query, params);
      
      return result.lastID > 0;

    } catch (error: any) {
      console.error("Erro ao inserir vacinação:", error.message);
      return false;
    }
  }

}