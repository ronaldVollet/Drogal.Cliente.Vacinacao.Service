import { Database, open } from "sqlite";
import sqlite3 from "sqlite3";
import { VacinacaoDTO } from "./types/dto";
import { Farmaceutico, RelatorioVacinacao, Usuario, UsuarioVacinacao, Vacinacao } from "./types/model";

/**
 * @description
 * Instância única (Singleton) de conexão com o banco SQLite.
 * 
 * Garante que apenas uma conexão seja reutilizada durante o ciclo de vida da aplicação.
 */
let dbInstance: Database | null = null;

/**
 * @description
 * Retorna uma conexão ativa com o banco SQLite.
 * 
 * Caso não exista uma conexão previamente criada,
 * uma nova será inicializada.
 */
const getConnection = async (): Promise<Database> => {
  if (!dbInstance) {
    dbInstance = await open({
      filename: "./sharedFiles/database.sqlite",
      driver: sqlite3.Database
    });
  }

  return dbInstance;
};

/**
 * @description
 * Camada de repositório responsável por acesso aos dados (Data Access Layer).
 * 
 * Contém métodos para:
 * - Consulta de dados
 * - Inserção
 * - Atualização
 */
export const __REPOSITORY__ = {

  /**
   * @description
   * Retorna todos os farmacêuticos cadastrados.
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
   * @description
   * Retorna todas as vacinações ativas.
   * 
   * Regras:
   * - Apenas registros com situação 'A' (ativos)
   * - Ordenação por nome do paciente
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
        vc.VC_Gestante,
        vc.VC_Cancelado,
        vc.VC_DataHoraCancelamento
      FROM VacinacaoCaterpillar vc
      WHERE VC_Id > 0
        AND IFNULL(VC_Situacao, 'I') = 'A'
      ORDER BY VC_Paciente ASC
    `;

    return db.all<Vacinacao[]>(query);
  },

  /**
   * @description
   * Busca um usuário com base no CPF e senha.
   * 
   * Regras:
   * - Remove espaços com TRIM
   * - Senha é convertida para uppercase antes da comparação
   * 
   * @param cpf CPF do usuário
   * @param senha Senha do usuário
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
   * @description
   * Busca um usuário com base no CPF e senha.
   * 
   * Regras:
   * - Remove espaços com TRIM
   * - Senha é convertida para uppercase antes da comparação
   * 
   * @param cpf CPF do usuário
   * @param senha Senha do usuário
   */
  async getUsuarioByEmailLogin(
    email: string,
    senha: string
  ): Promise<UsuarioVacinacao | undefined> {
    const db = await getConnection();

    const query = `
      SELECT 
        uv.email AS email, 
        uv.nomeusuario AS usuario 
      FROM UsuarioVacinacao uv 
      WHERE LOWER(uv.email) = LOWER(?) 
        AND uv.senha = ? 
        AND uv.ativo = 1 
      LIMIT 1
    `;

    return db.get<UsuarioVacinacao>(query, [email, senha]);
  },

  /**
   * @description
   * Atualiza um registro de vacinação existente.
   * 
   * Regras de negócio:
   * - Se confirmado, define data/hora automaticamente
   * - Se cancelado, define data/hora de cancelamento e remove confirmação
   */
  async atualizarDadosVacinacao(vacinacao: VacinacaoDTO): Promise<boolean> {
    const db = await getConnection();

    console.log(vacinacao)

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
   * @description
   * Insere um novo registro de vacinação.
   * 
   * Regras de negócio:
   * - Define automaticamente a data de confirmação se aplicável
   */
  async incluirDadosVacinacao(vacinacao: any): Promise<boolean> {

    const db = await getConnection();

    try {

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
  },

  /**
   * @description
   * Responsável por consultar o banco de dados SQLite e retornar o relatório
   * de vacinação da tabela `VacinacaoCaterpillar`.
   *
   * A consulta aplica as seguintes regras:
   * - Retorna apenas registros onde existe um farmacêutico associado (`VC_Farmaceutico IS NOT NULL`)
   * - Considera apenas registros com situação ativa (`VC_Situacao = 'A'`)
   * - Adiciona dois campos derivados:
   *    - `Data`: extraída de `VC_DataHoraConfirmacao` (apenas a data)
   *    - `Quantidade`: valor fixo igual a 1 (utilizado para agregações futuras)
   *
   * Em caso de erro durante a execução da query ou conexão com o banco,
   * o erro é logado no console e um array vazio é retornado para manter
   * a consistência do retorno.
   *
   * @returns {Promise<RelatorioVacinacao[]>}
   * Promise contendo a lista de registros do relatório de vacinação.
   * Retorna um array vazio em caso de falha.
   */
  async relatorioVacinacao(DataFinal: string, DataInicial: string): Promise<RelatorioVacinacao[]> {

    const db = await getConnection();

    try {

      let query = `
        SELECT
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
            VC_Cancelado,
            VC_DataHoraCancelamento,
            VC_Situacao,
            VC_DataSituacao,
            VC_ProfissionalSaude,
            VC_Gestante,
            date(VC_DataHoraConfirmacao) AS Data,
            1 AS Quantidade
        FROM VacinacaoCaterpillar
        WHERE VC_Farmaceutico IS NOT NULL
          AND VC_Situacao = 'A'
          AND IFNULL(VC_Cancelado, 0) = 0
      `;

      // Data inicial
      if (DataInicial) {
        const di = new Date(DataInicial).toISOString().slice(0, 10);
        query += ` AND VC_DataHoraConfirmacao >= '${di} 00:00:00'`;
      }

      // Data final (exclusiva +1 dia)
      if (DataFinal) {
        const df = new Date(DataFinal);
        df.setDate(df.getDate() + 1);
        const dfExclusiva = df.toISOString().slice(0, 10);
        query += ` AND VC_DataHoraConfirmacao < '${dfExclusiva} 00:00:00'`;
      }

      const result = await db.all<RelatorioVacinacao[]>(query);

      return result;

    } catch (error: any) {
      console.error("Erro ao consultar vacinação:", error.message);
      return [];
    }
    
  }
};