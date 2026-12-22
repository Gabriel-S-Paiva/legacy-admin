/** Short names of the 17 goals, for lists and forms. Icons in public/ods are the official ones. */
export const SDGS: Record<number, string> = {
  1: 'Erradicar a pobreza',
  2: 'Erradicar a fome',
  3: 'Saúde de qualidade',
  4: 'Educação de qualidade',
  5: 'Igualdade de género',
  6: 'Água potável e saneamento',
  7: 'Energias renováveis e acessíveis',
  8: 'Trabalho digno e crescimento económico',
  9: 'Indústria, inovação e infraestruturas',
  10: 'Reduzir as desigualdades',
  11: 'Cidades e comunidades sustentáveis',
  12: 'Produção e consumo sustentáveis',
  13: 'Ação climática',
  14: 'Proteger a vida marinha',
  15: 'Proteger a vida terrestre',
  16: 'Paz, justiça e instituições eficazes',
  17: 'Parcerias para os objetivos',
};
export const SDG_NUMBERS = Object.keys(SDGS).map(Number);
export const sdgIcon = (n: number) => `/ods/ods-${String(n).padStart(2, '0')}.svg`;
