export interface OpcionSelect {
  value: string;
  label: string;
}

export const TIPOS_CENTRO: OpcionSelect[] = [
  { value: 'PRIVADO', label: 'Privado' },
  { value: 'PUBLICO', label: 'Público' },
  { value: 'MIXTO', label: 'Mixto' },
];

export const CLASIFICACIONES: OpcionSelect[] = [
  { value: 'CENTRO_INFANTIL', label: 'Centro Infantil' },
  {
    value: 'ATENCION_NINEZ_ADOLESCENCIA',
    label: 'Centros de Atención a la Niñez y Adolescencia',
  },
  {
    value: 'ESPECIALIZADO_CAPACIDADES_DIFERENTES',
    label: 'Centros Especializados para Personas con Capacidades Diferentes',
  },
  {
    value: 'ACOGIDA_ADULTO_MAYOR',
    label: 'Centros de Acogida para el Adulto Mayor',
  },
  {
    value: 'VICTIMAS_TRATA_TRAFICO',
    label: 'Centros de Atención a Víctimas de Trata y Tráfico de Personas',
  },
  {
    value: 'VICTIMAS_VIOLENCIA',
    label: 'Centros de Atención a Personas Víctimas de Violencia',
  },
];

export const SUBCLASIFICACIONES_POR_CLASIFICACION: Record<string, OpcionSelect[]> = {
  CENTRO_INFANTIL: [
    {
      value: 'LACTANTES_0_A_2_ANOS',
      label: 'Atención especializada a lactantes (0 a 2 años)',
    },
    {
      value: 'INFANTES_0_A_5_ANOS',
      label: 'Atención especializada a infantes (0 a 5 años)',
    },
  ],
  ATENCION_NINEZ_ADOLESCENCIA: [
    { value: 'ACOGIMIENTO_TRANSITORIO', label: 'Acogimiento Transitorio' },
    { value: 'ACOGIMIENTO_PERMANENTE', label: 'Acogimiento Permanente' },
    {
      value: 'ORIENTACION_TRATAMIENTO_DROGAS_ALCOHOL',
      label: 'Orientación y tratamiento a NNA dependientes de drogas y alcohol',
    },
    {
      value: 'REGIMEN_SEMI_LIBERTAD',
      label: 'Cumplimiento del régimen de semi-libertad',
    },
    {
      value: 'REGIMEN_LIBERTAD_ASISTIDA',
      label: 'Cumplimiento del régimen de libertad asistida',
    },
    { value: 'PRIVACION_LIBERTAD', label: 'Centros de privación de libertad' },
    {
      value: 'NINEZ_ADOLESCENCIA_CAPACIDADES_DIFERENTES',
      label: 'Atención a NNA con capacidades diferentes',
    },
  ],
  ESPECIALIZADO_CAPACIDADES_DIFERENTES: [
    { value: 'DISCAPACIDAD_FISICA_MOTORA', label: 'Discapacidad física – motora' },
    { value: 'DISCAPACIDAD_VISUAL', label: 'Discapacidad visual' },
    { value: 'DISCAPACIDAD_AUDITIVA', label: 'Discapacidad auditiva' },
    { value: 'DISCAPACIDAD_INTELECTUAL', label: 'Discapacidad intelectual' },
    { value: 'DISCAPACIDAD_MENTAL_PSIQUICA', label: 'Discapacidad mental o psíquica' },
    { value: 'DISCAPACIDAD_MULTIPLE', label: 'Discapacidad múltiple' },
  ],
  ACOGIDA_ADULTO_MAYOR: [
    { value: 'HOGAR', label: 'Hogar' },
    { value: 'ASILO', label: 'Asilo' },
    {
      value: 'CASA_REPOSO_TERCERA_EDAD',
      label: 'Casa de reposo para la tercera edad',
    },
    { value: 'GERIATRICO', label: 'Geriátrico' },
  ],
  VICTIMAS_TRATA_TRAFICO: [
    {
      value: 'VICTIMAS_TRATA_TRAFICO_PERSONAS',
      label: 'Centros de Atención a Víctimas de Trata y Tráfico de Personas',
    },
  ],
  VICTIMAS_VIOLENCIA: [
    {
      value: 'EMERGENCIA_VIOLENCIA_INTRAFAMILIAR',
      label: 'Emergencia para víctimas de violencia intrafamiliar',
    },
    {
      value: 'CASA_ACOGIDA_REFUGIO_TEMPORAL_MUJERES',
      label: 'Casas de acogida y refugio temporal para mujeres',
    },
  ],
};

export function obtenerEtiquetaClasificacion(valor: string): string {
  return CLASIFICACIONES.find((c) => c.value === valor)?.label ?? valor;
}