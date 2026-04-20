import { Database, open } from "sqlite";
import sqlite3 from "sqlite3";
import { FarmaceuticoDTO, UsuarioDTO, UsuarioVacinacaoDTO, VacinacaoDTO } from "./types/dto";
import { Farmaceutico, RelatorioVacinacao, Usuario, UsuarioVacinacao, Vacinacao } from "./types/model";
import { generateNowISOLocal, getFormattedDateForBackup } from "./utils";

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
        vc.VC_DataHoraCancelamento,
        vc.VC_DataHoraSincronizacao
      FROM VacinacaoCaterpillar vc
      WHERE VC_Id > 0
        AND IFNULL(VC_Situacao, 'I') = 'A'
      ORDER BY VC_Paciente ASC
    `;

    return db.all<Vacinacao[]>(query);
  },

   /**
   * @description
   * Sincroniza e retorna as vacinações que precisam ser enviadas ou atualizadas no servidor.
   * * Regras de Sincronização:
   * 1. Marca com a data atual registros que nunca foram sincronizados (mas que já foram confirmados ou cancelados).
   * 2. Marca registros que já foram sincronizados anteriormente, mas que sofreram alterações (nova confirmação ou cancelamento) após a última sincronização.
   * 3. Retorna apenas os registros ativos ('A') que foram marcados nesta operação.
   */
  async updateAndGetVacinacoes(date: string): Promise<Vacinacao[]> {
    const db = await getConnection();

    try {
      //Inicia a transação 
      await db.run("BEGIN TRANSACTION");

      const updateQuery = `
        UPDATE 
          VacinacaoCaterpillar
        SET
          VC_DataHoraSincronizacao = ?
        WHERE 
          (VC_DataHoraSincronizacao IS NULL AND (VC_DataHoraConfirmacao IS NOT NULL OR VC_DataHoraCancelamento IS NOT NULL)) 
            OR
              (VC_DataHoraSincronizacao IS NOT NULL 
                AND (VC_DataHoraCancelamento > VC_DataHoraSincronizacao OR VC_DataHoraConfirmacao > VC_DataHoraSincronizacao)
              )
      `;

      const teste = await db.run(updateQuery, [date]);
      
      const selectQuery = `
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
          vc.VC_DataHoraCancelamento,
          vc.VC_DataHoraSincronizacao
        FROM VacinacaoCaterpillar vc
        WHERE VC_Id > 0
          AND IFNULL(VC_Situacao, 'I') = 'A'
          AND vc.VC_DataHoraSincronizacao = ? 
        ORDER BY VC_Paciente ASC
      `;

      const result = db.all<Vacinacao[]>(selectQuery, [date]);

      await db.run("COMMIT");
      return result;

    } catch(error: any) {
      await db.run("ROLLBACK");
      console.error("Erro ao atualizar a Data da Sincronização e buscar as vacinações:", error.message);
      return []
    }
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

    try {

      if (vacinacao.Confirmacao && !vacinacao.DataHoraConfirmacao) {
        vacinacao.DataHoraConfirmacao = generateNowISOLocal();
      }

      if (vacinacao.Cancelado) {
        vacinacao.DataHoraCancelamento = generateNowISOLocal();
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
          VC_Gestante = ?,
          VC_DataHoraSincronizacao = ?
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
        vacinacao.DataHoraSincronizacao,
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
        vacinacao.DataHoraConfirmacao = generateNowISOLocal();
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
    
  },

    /**
   * Realiza a persistência em lote das vacinações no banco de dados local.
   * * @description
   * Este método utiliza uma transação SQL para garantir a integridade dos dados:
   * 1. Inicia uma transação (BEGIN TRANSACTION).
   * 2. Limpa integralmente a tabela 'VacinacaoCaterpillar' para evitar duplicidade.
   * 3. Itera sobre a lista de DTOs, mapeando os campos e convertendo booleanos para inteiros (0/1).
   * 4. Executa o COMMIT caso todas as inserções ocorram com sucesso.
   * 5. Em caso de qualquer falha, executa o ROLLBACK para restaurar o estado anterior do banco.
   * * @async
   * @param {VacinacaoDTO[]} listaVacinacao - Array de objetos contendo os dados das vacinações vindos da API.
   * @returns {Promise<boolean>} Retorna true se a tabela foi atualizada com sucesso, ou false em caso de erro.
   */
  async atualizarListaVacinacaoBaseLocal(listaVacinacao: VacinacaoDTO[]): Promise<boolean> {
    const db = await getConnection();

    try {
      //Inicia a transação 
      await db.run("BEGIN TRANSACTION");

      //Limpa a tabela antes de inserir os dados
      await db.run("DELETE FROM VacinacaoCaterpillar");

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
          VC_Gestante,
          VC_Cancelado,
          VC_DataHoraSincronizacao
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      for (const vacinacao of listaVacinacao) {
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
          vacinacao.Gestante ? 1 : 0,
          vacinacao.Cancelado ? 1 : 0,
          vacinacao.DataHoraSincronizacao ?? null,
        ];

        await db.run(query, params);
      }

      //confirma tudo no banco se gravou todos os dados que vieram do Online
      await db.run("COMMIT");
      return true;

    } catch (error: any) {
      //Se der erro em algum insert desfaz tudo 
      await db.run("ROLLBACK");
      console.error("Erro na atualização das vacinações:", error.message);
      return false;
    }
  },

  /**
 * Atualiza a lista de farmacêuticos autorizados no banco de dados local.
 * * @description
 * Responsável por sincronizar a tabela 'FarmaceuticoCaterpillar' com os dados online:
 * 1. Garante que a operação seja atômica através do uso de transações.
 * 2. Remove todos os registros antigos (DELETE) antes de iniciar a nova carga.
 * 3. Mapeia os códigos, nomes e registros profissionais (CRF) para as colunas correspondentes.
 * 4. Finaliza a transação apenas se todos os registros forem inseridos corretamente.
 * 5. Garante a segurança dos dados locais desfazendo alterações (ROLLBACK) se houver erro no processo.
 * * @async
 * @param {FarmaceuticoDTO[]} listaFarmaceutico - Array de objetos com os dados dos farmacêuticos.
 * @returns {Promise<boolean>} Retorna true se a sincronização local foi concluída, ou false em caso de falha.
 */
  async atualizarListaFarmaceuticoBaseLocal(listaFarmaceutico: FarmaceuticoDTO[]): Promise<boolean> {
    const db = await getConnection();

    try {
      //Inicia a transação 
      await db.run("BEGIN TRANSACTION");

      //Limpa a tabela antes de inserir os dados
      await db.run("DELETE FROM FarmaceuticoCaterpillar");

      const query = `
        INSERT INTO FarmaceuticoCaterpillar (
          FC_Codigo,
          FC_Nome,
          FC_CRF
        )
        VALUES (?, ?, ?)
      `;

      for (const farmaceutico of listaFarmaceutico) {
        const params = [
          farmaceutico.Codigo,
          farmaceutico.Nome,
          farmaceutico.CRF
        ];

        await db.run(query, params);
      }

      //confirma tudo no banco se gravou todos os dados que vieram do Online
      await db.run("COMMIT");
      return true;

    } catch (error: any) {
      //Se der erro em algum insert desfaz tudo 
      await db.run("ROLLBACK");
      console.error("Erro na atualização dos farmacêuticos:", error.message);
      return false;
    }
  },

    /**
   * Sincroniza a listagem de usuários com permissão de acesso ao módulo de vacinação no banco local.
   * * @description
   * Realiza uma atualização em lote (bulk update) com foco em segurança e consistência:
   * 1. Abre uma transação para garantir que a lista de usuários só seja alterada se todos os registros forem processados.
   * 2. Executa o truncate (DELETE) da tabela 'UsuarioVacinacao' para garantir que usuários removidos no servidor também percam o acesso local.
   * 3. Mapeia credenciais (email, usuário, senha) e o status de ativação para persistência offline.
   * 4. Utiliza o mecanismo de ROLLBACK para evitar que falhas parciais deixem a tabela de usuários vazia ou inconsistente.
   * * @async
   * @param {UsuarioVacinacaoDTO[]} listaUsuariosVacinacao - Lista de objetos contendo credenciais e status dos usuários.
   * @returns {Promise<boolean>} Retorna true se os usuários foram atualizados com sucesso; false em caso de falha na transação.
   */
  async atualizarListaUsuariosVacinacaoBaseLocal(listaUsuariosVacinacao: UsuarioVacinacaoDTO[]): Promise<boolean> {
    const db = await getConnection();

    try {
      //Inicia a transação 
      await db.run("BEGIN TRANSACTION");

      //Limpa a tabela antes de inserir os dados
      await db.run("DELETE FROM UsuarioVacinacao");

      const query = `
        INSERT INTO UsuarioVacinacao (
          email,
          nomeusuario,
          senha,
          ativo
        )
        VALUES (?, ?, ?, ?)
      `;

      for (const usuarioVacinacao of listaUsuariosVacinacao) {
        const params = [
          usuarioVacinacao.Email,
          usuarioVacinacao.Usuario,
          usuarioVacinacao.Senha,
          usuarioVacinacao.Ativo,
        ];

        await db.run(query, params);
      }

      //confirma tudo no banco se gravou todos os dados que vieram do Online
      await db.run("COMMIT");
      return true;

    } catch (error: any) {
      //Se der erro em algum insert desfaz tudo 
      await db.run("ROLLBACK");
      console.error("Erro na atualização dos UsuáriosVacinação:", error.message);
      return false;
    }
  },
  
  /**
   * Realiza a sincronização completa da base de usuários administrativa e operacional no banco local.
   * * @description
   * Este método é responsável por atualizar o perfil detalhado dos usuários, garantindo que
   * informações de RH, hierarquia e credenciais estejam disponíveis offline:
   * 1. Utiliza o padrão de Transação Atômica (BEGIN/COMMIT) para assegurar que a base não fique inconsistente.
   * 2. Executa a limpeza da tabela 'Usuario' (Purge) para refletir exatamente o estado atual do servidor (Caterpillar).
   * 3. Mapeia um conjunto extenso de dados (22 campos), incluindo tokens de autenticação, informações de cargo, 
   * setor e datas de controle (admissão/último acesso).
   * 4. Atua como mecanismo de segurança, permitindo a validação de permissões de acesso por nível e filial em modo offline.
   * 5. Garante a integridade através do ROLLBACK automático em caso de falha em qualquer registro da lista.
   * * @async
   * @method atualizarListaUsuariosBaseLocal
   * @param {UsuarioDTO[]} listaUsuarios - Array contendo os objetos de dados completos dos usuários.
   * @returns {Promise<boolean>} Retorna true se a carga total foi persistida; false em caso de erro no processo.
   */
  async atualizarListaUsuariosBaseLocal(listaUsuarios: UsuarioDTO[]): Promise<boolean> {
    const db = await getConnection();

    try {
      //Inicia a transação 
      await db.run("BEGIN TRANSACTION");

      //Limpa a tabela antes de inserir os dados
      await db.run("DELETE FROM Usuario");

      const query = `
        INSERT INTO Usuario (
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
        )
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;

      for (const usuario of listaUsuarios) {
        const params = [
          usuario.CodigoUsuario,
          usuario.Nome,
          usuario.Senha,
          usuario.NivelAcesso,
          usuario.Situacao,
          usuario.CodigoFuncionario,
          usuario.DataUltimoAcesso,
          usuario.DataUltimaAlteracaoSenha,
          usuario.CodigoCracha,
          usuario.CodigoVendedorUnico,
          usuario.Cpf,
          usuario.CodigoCargo,
          usuario.Cargo,
          usuario.CodigoSetor,
          usuario.DescricaoSetor,
          usuario.Email,
          usuario.FilialLotacao,
          usuario.DataAdmissao,
          usuario.DataRescisao,
          usuario.CodigoResponsavel,
          usuario.DataUltimaAlteracao,
          usuario.Token,
        ];

        await db.run(query, params);
      }

      //confirma tudo no banco se gravou todos os dados que vieram do Online
      await db.run("COMMIT");
      return true;

    } catch (error: any) {
      //Se der erro em algum insert desfaz tudo 
      await db.run("ROLLBACK");
      console.error("Erro na atualização dos Usuários:", error.message);
      return false;
    }
  },

  /**
   * @description
   * Retorna a última data de sincronização
   */
  async getDataUltimaSincronizacao(): Promise<string> {
    const db = await getConnection();

    const query = `
      SELECT MAX(VC_DataHoraSincronizacao) AS data
        FROM VacinacaoCaterpillar;
    `;

    const result = await db.get<{data: string}>(query);
    
    return result?.data || "";
  },

};