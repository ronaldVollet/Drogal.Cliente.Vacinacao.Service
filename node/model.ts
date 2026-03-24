/**
 * Representa um farmacêutico
 */
export interface Farmaceutico {
  FC_Codigo: number;
  FC_Nome: string;
  FC_CRF: string;
}

/**
 * Representa um registro de vacinação
 */
export interface Vacinacao {
  VC_Id: number;
  VC_Paciente: string;
  VC_Cpf: string;
  VC_DataNascimento: string;
  VC_Tipo: string;
  VC_Titular: string;
  VC_Matricula: string;
  VC_Confirmacao: string;
  VC_DataHoraConfirmacao: string;
  VC_Farmaceutico: string;
  VC_CRF: string;
  VC_Vacina: string;
  VC_DoseAplicada: string;
  VC_NumeroLote: string;
  VC_Fabricante: string;
  VC_Empresa: string;
  VC_DrogalCNPJ: string;
  VC_UsuarioLogado: string;
  VC_Situacao: string;
  VC_ProfissionalSaude: string;
  VC_Gestante: string;
}