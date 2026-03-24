import { __REPOSITORY__ } from "./repository";
import { FarmaceuticoDTO, VacinacaoDTO } from "./types";
import { generateToken } from "./utils";

/**
 * Tipos auxiliares
 */
interface LoginPayload {
  cpf: string;
  senha: string;
}


/**
 * Services em objeto literal
 */
const __SERVICES__ = {

  caterpillar: {

    /**
     * Retorna vacinações ativas
     */

    async dadosvacina(): Promise<VacinacaoDTO[]> {
      
      try {

        const data = await __REPOSITORY__.getVacinacoes();

        const _:VacinacaoDTO[] = data.map(dbItem=>({
          Id:dbItem.VC_Id,
          Paciente:dbItem.VC_Paciente,
          Cpf:dbItem.VC_Cpf,
          DataNascimento:dbItem.VC_DataNascimento,
          Tipo:dbItem.VC_Tipo,
          Titular:dbItem.VC_Titular,
          Matricula:dbItem.VC_Matricula,
          Confirmacao:dbItem.VC_Confirmacao ? true : false,
          DataHoraConfirmacao:dbItem.VC_DataHoraConfirmacao,
          Farmaceutico:dbItem.VC_Farmaceutico,
          CRF:dbItem.VC_CRF,
          Vacina:dbItem.VC_Vacina,
          DoseAplicada:dbItem.VC_DoseAplicada,
          ProfissionalSaude:dbItem.VC_Confirmacao ? true : false,
          Gestante:dbItem.VC_Confirmacao ? true : false,
          NumeroLote:dbItem.VC_NumeroLote,
          Fabricante:dbItem.VC_Fabricante,
          Empresa:dbItem.VC_Empresa,
          DrogalCNPJ:dbItem.VC_DrogalCNPJ,
          UsuarioLogado:dbItem.VC_UsuarioLogado,
          Cancelado:false,
          DataHoraCancelamento:null
        }))
        
        return _;
        
      } catch {
        throw new Error("Erro ao buscar dados de vacinação");
      }

    },

    /**
     * Retorna farmacêuticos
     */

    async farmaceuticos(): Promise<FarmaceuticoDTO[]> {
      
      try {

        const data = await __REPOSITORY__.getFarmaceuticos();

        const _:FarmaceuticoDTO[] = data.map(dbItem=>({
          Codigo:dbItem.FC_Codigo,
          Nome:dbItem.FC_Nome,
          CRF:dbItem.FC_CRF
        }));

        return _;

      } catch {

        throw new Error("Erro ao buscar farmacêuticos");

      }

    },

    /**
     * Método reservado (não implementado)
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

    }

  },

  authentication: {

    /**
     * Login simples (mock)
     */
    
    async login(payload: LoginPayload): Promise<string | null> {

      const { cpf, senha } = payload;

      if (!cpf || !senha) return ""

      try {

        const user = await __REPOSITORY__.getUsuarioByCPFLogin(cpf, senha);
        const token = generateToken(user);
        return token

      } catch(ex) {
        throw new Error("Falha na etapa 02");
      }

    }
  }
};

export default __SERVICES__;