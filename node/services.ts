import { __REPOSITORY__ } from "./repository";
import { FarmaceuticoDTO, VacinacaoDTO } from "./types/dto";
import { RelatorioVacinacao } from "./types/model";
import { generateNowISOLocal, generateToken } from "./utils";

/**
 * @description
 * Payload de login contendo CPF e senha do usuário.
 */
interface LoginPayload {
  /** @description CPF do usuário */
  cpf: string;

  /** @description Senha do usuário */
  senha: string;
}

/**
 * @description
 * Payload de login contendo email e senha do usuário.
 */
interface LoginCaterpillarPayload {
  /** @description email do usuário */
  email: string;

  /** @description Senha do usuário */
  password: string;
}

/**
 * @description
 * Váriavel verifica se já têm uma sincronização rodando em segundo plano
 */
let isSyncing = false;

/**
 * @description
 * Objeto de serviços (Services) da aplicação.
 * 
 * Contém os módulos:
 * - caterpillar: operações relacionadas à vacinação e farmacêuticos
 * - authentication: autenticação de usuários
 */
const __SERVICES__ = {

  caterpillar: {

    /**
     * @description
     * Retorna todas as vacinações ativas.
     * 
     * Regras de negócio:
     * - Converte valores do banco para DTO
     * - Define campos booleanos (Confirmacao, ProfissionalSaude, Gestante)
     * - Campos Cancelado e DataHoraCancelamento são padronizados
     * 
     * @returns Array de VacinacaoDTO
     * @throws Erro caso falhe a consulta ao repositório
     */
    async dadosvacina(): Promise<VacinacaoDTO[]> {

      try {
        
        const data = await __REPOSITORY__.getVacinacoes();

        const _: VacinacaoDTO[] = data.map(dbItem => ({
          Id: dbItem.VC_Id,
          Paciente: dbItem.VC_Paciente,
          Cpf: dbItem.VC_Cpf,
          DataNascimento: dbItem.VC_DataNascimento,
          Tipo: dbItem.VC_Tipo,
          Titular: dbItem.VC_Titular,
          Matricula: dbItem.VC_Matricula,
          Confirmacao: dbItem.VC_Confirmacao ? true : false,
          DataHoraConfirmacao: dbItem.VC_DataHoraConfirmacao,
          Farmaceutico: dbItem.VC_Farmaceutico,
          CRF: dbItem.VC_CRF,
          Vacina: dbItem.VC_Vacina,
          DoseAplicada: dbItem.VC_DoseAplicada,
          ProfissionalSaude: dbItem.VC_Confirmacao ? true : false,
          Gestante: dbItem.VC_Confirmacao ? true : false,
          NumeroLote: dbItem.VC_NumeroLote,
          Fabricante: dbItem.VC_Fabricante,
          Empresa: dbItem.VC_Empresa,
          DrogalCNPJ: dbItem.VC_DrogalCNPJ,
          UsuarioLogado: dbItem.VC_UsuarioLogado,
          Cancelado: dbItem.VC_Cancelado ? true : false,
          DataHoraCancelamento: dbItem.VC_DataHoraCancelamento,
          DataHoraSincronizacao: dbItem.VC_DataHoraSincronizacao
        }));

        return _;
      } catch {
        throw new Error("Erro ao buscar dados de vacinação");
      }
    },

    /**
     * @description
     * Retorna todos os farmacêuticos cadastrados.
     * 
     * Converte os registros do banco para DTO.
     * 
     * @returns Array de FarmaceuticoDTO
     * @throws Erro caso falhe a consulta ao repositório
     */
    async farmaceuticos(): Promise<FarmaceuticoDTO[]> {
      try {
        const data = await __REPOSITORY__.getFarmaceuticos();

        const _: FarmaceuticoDTO[] = data.map(dbItem => ({
          Codigo: dbItem.FC_Codigo,
          Nome: dbItem.FC_Nome,
          CRF: dbItem.FC_CRF
        }));

        return _;
      } catch {
        throw new Error("Erro ao buscar farmacêuticos");
      }
    },

    /**
     * @description
     * Salva ou atualiza os dados de vacinação.
     * 
     * Regras:
     * - Se o DTO possui Id > 0, atualiza o registro existente
     * - Caso contrário, insere um novo registro
     * 
     * @param vacinacao DTO de vacinação a ser persistido
     * @returns true se a operação for bem-sucedida, false caso contrário
     */
    async salvarDadosVacinacao(vacinacao: VacinacaoDTO): Promise<boolean> {
      try {
        let retorno = false;

        if (vacinacao.Id && vacinacao.Id > 0) {
          retorno = await __REPOSITORY__.atualizarDadosVacinacao(vacinacao);
        } else {
          retorno = await __REPOSITORY__.incluirDadosVacinacao(vacinacao);
        }

        return retorno;
      } catch (error) {
        return false;
      }
    },

    /**
     * @description
     * Responsável por obter o relatório de vacinação através do repositório.
     *
     * Executa a chamada para `relatorioVacinacao` e retorna a lista de registros
     * contendo os dados consolidados de vacinação.
     *
     * Em caso de erro na requisição ou processamento, a função trata a exceção
     * e retorna um array vazio, garantindo que a aplicação não quebre e mantendo
     * um retorno consistente.
     *
     * @returns {Promise<RelatorioVacinacao[]>}
     * Promise contendo uma lista de relatórios de vacinação.
     * Retorna um array vazio em caso de falha.
     */
    async relatorioVacinacao({ DataFinal, DataInicial }:{DataFinal:string, DataInicial:string}): Promise<RelatorioVacinacao[]> {

      try {
        const retorno = await __REPOSITORY__.relatorioVacinacao(DataFinal, DataInicial);
        return retorno;
      } catch (error) {
        return [];
      }

    },

    /**
     * Realiza a sincronização em lote das vacinações locais com o servidor remoto.
     *
     * Fluxo de execução:
     * 1. Gera um timestamp local e marca/busca registros pendentes no banco SQLite.
     * 2. Caso existam itens, mapeia-os para o formato DTO aceito pela API.
     * 3. Envia o lote via POST para o endpoint de vacinação offline.
     * 4. Valida a resposta HTTP e o corpo JSON de retorno.
     *
     * @async
     * @function sincronizar
     * @param {string} authorization - Token JWT para autenticação (Bearer).
     * * @returns {Promise<any | boolean>} 
     * Retorna o objeto de resposta da API (sucesso, total, mensagem) em caso de êxito,
     * um array vazio se não houver dados para sincronizar, 
     * ou `false` em caso de erro crítico ou falha na requisição.
     *
     * @throws {Error} Lança erro se o status HTTP for diferente de 2xx.
     *
     * @remarks
     * - Utiliza o repositório local para identificar registros novos ou alterados.
     * - Implementa tratamento de erro básico com log no console e retorno booleano.
     * - Os campos booleanos (Confirmacao, Cancelado, etc.) são convertidos explicitamente.
     * - **Atenção:** Os headers `xdrogalpkey` e `Authorization` possuem valores fixos/hardcoded 
     * que podem precisar de parametrização futura.
     */
    sincronizar: async (authorization: string): Promise<any> => {
      //Verifica se já tem algo rodando
      if (isSyncing) {
        return { 
          sucesso: false, 
          mensagem: 'Uma sincronização já está em andamento. Por favor aguarde.' 
        };
      }

      try {
        isSyncing = true;

        const DATE = generateNowISOLocal()
        const dbItems = await __REPOSITORY__.updateAndGetVacinacoes(DATE);

        if (dbItems?.length === 0) return {sucesso: true, mensagem: 'Os dados do banco local já estão sincronizados'};

        const data = dbItems.map(item => ({
          Id: item.VC_Id,
          Paciente: item.VC_Paciente,
          Cpf: item.VC_Cpf,
          DataNascimento: item.VC_DataNascimento,
          Tipo: item.VC_Tipo,
          Titular: item.VC_Titular,
          Matricula: item.VC_Matricula,
          Confirmacao: Boolean(item.VC_Confirmacao),
          DataHoraConfirmacao: item.VC_DataHoraConfirmacao,
          Farmaceutico: item.VC_Farmaceutico,
          CRF: item.VC_CRF,
          Vacina: item.VC_Vacina,
          DoseAplicada: item.VC_DoseAplicada,
          ProfissionalSaude: Boolean(item.VC_ProfissionalSaude),
          Gestante: Boolean(item.VC_Gestante),
          NumeroLote: item.VC_NumeroLote,
          Fabricante: item.VC_Fabricante,
          Empresa: item.VC_Empresa,
          DrogalCNPJ: item.VC_DrogalCNPJ,
          UsuarioLogado: item.VC_UsuarioLogado,
          Cancelado: Boolean(item.VC_Cancelado),
          DataHoraCancelamento: item.VC_DataHoraCancelamento,
          DataHoraSincronizacao: item.VC_DataHoraSincronizacao,
        }))
  
        const response = await fetch(
          // 'http://localhost:44363/caterpillar/ctp-v1/vacinacao-offline',
          'https://apigateway.drogal.com.br/vacinacao/vacinacao-offline',
          {
            method: "POST",
            body: JSON.stringify(data),
            headers: {
              "Content-Type": "application/json",
              "xdrogalpkey": "8c4741a4-304c-47c4-a4f3-619007a3218b",
              "Authorization": 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2RpZ28iOiJEcm9nYWwtMCIsInVzdWFyaW8iOiJEcm9nYWwiLCJjYXJnbyI6IiIsInBlcmZpbCI6IjAiLCJEZWNyaWNhb1BlcmZpbCI6IiIsIlZlcnNhbyI6IiIsIkRhdGFVbHRpbWFBbHRlcmFjYW8iOiIiLCJEYXRhSG9yYVNlcnZlciI6IiIsIkNvZGlnb1NldG9yIjoiMCIsIkRlc2NyaWNhb1NldG9yIjoiIiwibmJmIjoxNzczNDIzNjIxLCJleHAiOjE4MDQ5NTk2MjEsImlhdCI6MTc3MzQyMzYyMSwiaXNzIjoiaHR0cHM6Ly9hcGlhY2Vzc29hd3MuZHJvZ2FsLmNvbS5ici8iLCJhdWQiOiJodHRwczovL2FwaWFjZXNzb2F3cy5kcm9nYWwuY29tLmJyLyJ9.MxeOWiYWK4fDaRAEs17qmfhPwVvTHo18Wq7XXuXBVf8'
            }
          }
        );

        if (!response.ok) {
          throw new Error(`Erro HTTP: ${response.status}`);
        }

        const result: {
          sucesso: boolean;
          totalRecebidos: number;
          mensagem: string;
        } = await response.json();

        return result;

      } catch (error: any) {
        console.error("[ERRO SINCRONIZAÇÃO]", error.message);
        return false;
      } finally {
        isSyncing = false;
      }
    },

    /**
   * Orquestra a carga offline baixando dados da API e persistindo no banco local.
   * * @description
   * 1. Consome o endpoint de 'carga-offline' via GET.
   * 2. Valida a resposta do servidor (campo Sucesso).
   * 3. Dispara a limpeza e inserção dos dados nos repositórios locais (SQLite).
   * 4. Monitora falhas individuais em cada tabela (Vacinação e Farmacêuticos).
   * * @async
   * @method atualizarDadosBaseLocal
   * @returns {Promise<Object>} Objeto 'statusGeral' contendo o sucesso/erro de cada etapa da sincronização.
   * @throws {Error} Captura falhas de rede ou processamento e mapeia no campo 'listaAtualizada.erro'.
   */
    async atualizarDadosBaseLocal() {
      let statusGeral = {
        listaAtualizada: {sucesso: false, erro: null},
        vacinacao: { sucesso: false, erro: null },
        farmaceuticos: { sucesso: false, erro: null },
        usuarioVacinacao: { sucesso: false, erro: null },
        usuario: {  sucesso: false, erro: null}
      };

      try {
        const response = await fetch(
          // 'http://localhost:44363/caterpillar/ctp-v1/carga-offline', //LOCAL
          'https://apigateway.drogal.com.br/vacinacao/carga-offline', //PRODUÇÃO
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
              "xdrogalpkey": "8c4741a4-304c-47c4-a4f3-619007a3218b",
              "Authorization": 'Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJjb2RpZ28iOiJEcm9nYWwtMCIsInVzdWFyaW8iOiJEcm9nYWwiLCJjYXJnbyI6IiIsInBlcmZpbCI6IjAiLCJEZWNyaWNhb1BlcmZpbCI6IiIsIlZlcnNhbyI6IiIsIkRhdGFVbHRpbWFBbHRlcmFjYW8iOiIiLCJEYXRhSG9yYVNlcnZlciI6IiIsIkNvZGlnb1NldG9yIjoiMCIsIkRlc2NyaWNhb1NldG9yIjoiIiwibmJmIjoxNzczNDIzNjIxLCJleHAiOjE4MDQ5NTk2MjEsImlhdCI6MTc3MzQyMzYyMSwiaXNzIjoiaHR0cHM6Ly9hcGlhY2Vzc29hd3MuZHJvZ2FsLmNvbS5ici8iLCJhdWQiOiJodHRwczovL2FwaWFjZXNzb2F3cy5kcm9nYWwuY29tLmJyLyJ9.MxeOWiYWK4fDaRAEs17qmfhPwVvTHo18Wq7XXuXBVf8'
            }
          }
        );
        
        if(!response) return statusGeral;;

        const dadosParaAtualizar = await response.json();

        if(dadosParaAtualizar.Sucesso) {
          statusGeral.listaAtualizada.sucesso = true;
          const data = dadosParaAtualizar?.Dados

          //LISTA VACINAÇÃO
          const retornoVacina = await __REPOSITORY__.atualizarListaVacinacaoBaseLocal(data.Vacinacoes);
          statusGeral.vacinacao.sucesso = retornoVacina

          //LISTA FARMACÊUTICO
          const retornoFarmaceutico = await __REPOSITORY__.atualizarListaFarmaceuticoBaseLocal(data.Farmaceuticos);
          statusGeral.farmaceuticos.sucesso = retornoFarmaceutico

          //LISTA USUÁRIO VACINAÇÃO
          const retornoUsuarioVacinacao = await __REPOSITORY__.atualizarListaUsuariosVacinacaoBaseLocal(data.UsuariosVacinacao);
          statusGeral.usuarioVacinacao.sucesso = retornoUsuarioVacinacao

          //LISTA USUÁRIO
          const retornoUsuario = await __REPOSITORY__.atualizarListaUsuariosBaseLocal(data.Usuarios);
          statusGeral.usuario.sucesso = retornoUsuario
          
          return statusGeral;
        }
        
        return statusGeral; 
      } catch (error: any) {
        console.error("Erro no Service ao atualizar base local:", error);

        statusGeral.listaAtualizada.erro = error.message;
        return statusGeral;
      }
    },

    /**
     * @description
     * Retorna a data da última sincronizacao
     */
    async dataUltimaSincronizacao(): Promise<any> {

      try {
        
        const data = await __REPOSITORY__.getDataUltimaSincronizacao();

        return data;
      } catch {
        throw new Error("Erro ao buscar última data de sincronização");
      }
    },

  },

  authentication: {

    /**
     * @description
     * Realiza login simples do usuário.
     * 
     * Fluxo:
     * - Valida presença de CPF e senha
     * - Consulta usuário no repositório
     * - Gera token JWT utilizando utilitário `generateToken`
     * 
     * @param payload Objeto contendo CPF e senha
     * @returns Token JWT em caso de sucesso ou string vazia se inválido
     * @throws Erro caso ocorra falha na consulta ao repositório
     */
    async login(payload: LoginPayload): Promise<string | null> {
      const { cpf, senha } = payload;

      if (!cpf || !senha) return "";

      try {
        const user = await __REPOSITORY__.getUsuarioByCPFLogin(cpf, senha);
        const token = generateToken(user);
        return token;
      } catch (ex) {
        throw new Error("Falha na etapa login");
      }
    },

    /**
     * @description
     * Realiza login simples do usuário.
     * 
     * Fluxo:
     * - Valida presença de email e senha
     * - Consulta usuário no repositório
     * - Gera token JWT utilizando utilitário `generateToken`
     * 
     * @param payload Objeto contendo email e senha
     * @returns Token JWT em caso de sucesso ou string vazia se inválido
     * @throws Erro caso ocorra falha na consulta ao repositório
     */
    async loginCaterpillar(payload: LoginCaterpillarPayload): Promise<string | null> {
      const { email, password } = payload;
      
      if (!email || !password) return "";

      try {

        const user = await __REPOSITORY__.getUsuarioByEmailLogin(email, password);

        const token = generateToken({
          cargo:'',
          codigocargo:0,
          codigocracha:0,
          codigofuncionario:0,
          codigoresponsavel:0,
          codigosetor:0,
          codigousuario:0,
          codigovendedorunico:0,
          cpf:'',
          dataadmissao:'',
          datarescisao:'',
          dataultimaalteracao:'',
          dataultimaalteracaosenha:'',
          dataultimoacesso:'',
          descricaosetor:'',
          email:user.email,
          filiallotacao:0,
          nivelacesso:0,
          nome:user.usuario,
          senha:'',
          situacao:'',
          token:''
        });
        
        return token;

      } catch (ex) {
        throw new Error("Falha na etapa loginCaterpillar");
      }
    }
  }

};

export default __SERVICES__;