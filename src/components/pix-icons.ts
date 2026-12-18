// Ícones próprios, coloridos, de 16 px. Desenhados para o Friend Mesh.

const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16">${body}</svg>`;
const STAR = `<path d="M8 1l2.1 4.6 5 .6-3.7 3.4 1 4.9L8 12l-4.4 2.5 1-4.9L.9 6.2l5-.6z"`;
const FACE = `<circle cx="8" cy="8" r="7"`;
const HEART = `<path d="M8 14S1 9.500 1 5.300A3.600 3.600 0 0 1 8 4a3.600 3.600 0 0 1 7 1.300C15 9.500 8 14 8 14z"`;
const HEAD = (x: number, body: string) => `<circle cx="${x}" cy="5" r="3" fill="#F5C08A" stroke="#A86F35" stroke-width=".6"/><path d="M${x - 5.5} 14.500c.3-4 2.500-5.500 5.500-5.500s5.200 1.500 5.500 5.500z" fill="${body}" stroke="#2B4A7A" stroke-width=".6"/>`;

export const PIX_ICONS = {
  perfil: svg(HEAD(8, "#4F86CF")),
  recados: svg(`<rect x="1.500" y="2.500" width="11" height="12" rx="1" fill="#fff" stroke="#7A8798"/><path d="M4 6h6M4 9h4" stroke="#7A8798"/><path d="M14.500 3l-6 7-1 2 2-.8 6-7z" fill="#F29B30" stroke="#A8610B" stroke-width=".5"/>`),
  fotos: svg(`<rect x="1" y="4" width="14" height="10" rx="1.500" fill="#A9B8CC" stroke="#5E6F86"/><circle cx="8" cy="9" r="3" fill="#fff" stroke="#5E6F86"/><rect x="5" y="2" width="6" height="2" fill="#5E6F86"/>`),
  videos: svg(`<rect x="1" y="3" width="10" height="10" rx="1" fill="#6D7F98" stroke="#46566C" stroke-width=".6"/><path d="M11 7l4-2.500v7L11 9z" fill="#C6453D"/>`),
  depoimentos: svg(`<g fill="#F0A91F" stroke="#B5780A" stroke-width=".5"><circle cx="8" cy="3.500" r="2.500"/><circle cx="8" cy="12.500" r="2.500"/><circle cx="3.500" cy="8" r="2.500"/><circle cx="12.500" cy="8" r="2.500"/></g><circle cx="8" cy="8" r="2.500" fill="#8A5A12"/>`),
  mensagens: svg(`<rect x="1" y="3" width="14" height="10" fill="#fff" stroke="#7A8798"/><path d="M1 3l7 6 7-6" fill="none" stroke="#7A8798"/>`),
  amigos: svg(HEAD(5.5, "#5AA86A") + HEAD(10.5, "#4F86CF")),
  comunidades: svg(`<path d="M8 1.500L1.500 7v7.500h13V7z" fill="#F3D9A4" stroke="#A8782A" stroke-width=".7"/><path d="M8 1L.8 7.200h14.400z" fill="#C65B4B" stroke="#8A3427" stroke-width=".6"/><rect x="6.300" y="9.500" width="3.400" height="5" fill="#7A5530"/>`),
  estrela: svg(`${STAR} fill="#FFC82E" stroke="#B5820A" stroke-width=".8"/>`),
  selos: svg(`<path d="M4.500 1h3l1 4.500-2.500.8zM11.500 1h-3l-1 4.500 2.500.8z" fill="#C6453D"/><circle cx="8" cy="10.500" r="4.800" fill="#FFC82E" stroke="#B5820A" stroke-width=".8"/><path d="M8 7.600l.9 1.800 2 .3-1.450 1.400.35 2L8 12.150l-1.800.95.350-2L5.100 9.700l2-.3z" fill="#fff"/>`),
  estrela_vazia: svg(`${STAR} fill="#fff" stroke="#9AA3AE" stroke-width=".9"/>`),
  confiavel: svg(`${FACE} fill="#FFD43B" stroke="#B5820A" stroke-width=".8"/><circle cx="5.500" cy="6.500" r="1"/><circle cx="10.500" cy="6.500" r="1"/><path d="M4.500 9.500c1.500 2.500 5.500 2.500 7 0" fill="none" stroke="#333"/>`),
  confiavel_vazio: svg(`${FACE} fill="#EEF1F5" stroke="#A9B2BE" stroke-width=".8"/><circle cx="5.500" cy="6.500" r="1" fill="#A9B2BE"/><circle cx="10.500" cy="6.500" r="1" fill="#A9B2BE"/><path d="M4.500 9.500c1.500 2.500 5.500 2.500 7 0" fill="none" stroke="#A9B2BE"/>`),
  legal: svg(`<rect x="1.500" y="1.500" width="13" height="13" rx="3" fill="#A9DDF5" stroke="#3F90B8"/><path d="M4 7V5a1 1 0 0 1 1-1h3" fill="none" stroke="#fff" stroke-width="1.600"/><path d="M9 12.500h3v-3" fill="none" stroke="#6DBCE0" stroke-width="1.400"/>`),
  legal_vazio: svg(`<rect x="1.500" y="1.500" width="13" height="13" rx="3" fill="#EEF1F5" stroke="#A9B2BE"/><path d="M4 7V5a1 1 0 0 1 1-1h3" fill="none" stroke="#fff" stroke-width="1.600"/>`),
  sexy: svg(`${HEART} fill="#F0525F" stroke="#A82632" stroke-width=".7"/>`),
  sexy_vazio: svg(`${HEART} fill="#EEF1F5" stroke="#A9B2BE" stroke-width=".7"/>`),
  mais_amigo: svg(`${HEAD(6, "#4F86CF")}<path d="M12.500 1.500v6M9.500 4.500h6" stroke="#2E8B3D" stroke-width="2"/>`),
  editar: svg(`<path d="M2 14l1-4L11.500 1.500l3 3L6 13z" fill="#F6C75B" stroke="#8A6412" stroke-width=".8"/><path d="M2 14l1-4 3 3z" fill="#444"/>`),
  configuracoes: svg(`<path d="M8 1l1.200 2.200 2.400-.6.5 2.400 2.400.8-1 2.200 1 2.200-2.400.8-.5 2.400-2.400-.6L8 15l-1.200-2.200-2.400.6-.5-2.400-2.400-.8 1-2.200-1-2.200 2.400-.8.5-2.400 2.400.6z" fill="#9AA8BA" stroke="#5E6F86" stroke-width=".6"/><circle cx="8" cy="8" r="2.400" fill="#fff" stroke="#5E6F86" stroke-width=".6"/>`),
  bloquear: svg(`<circle cx="8" cy="8" r="6" fill="#fff" stroke="#C6372C" stroke-width="2"/><path d="M4 12l8-8" stroke="#C6372C" stroke-width="2"/>`),
  denunciar: svg(`<path d="M3 1.500v13" stroke="#6B4A22" stroke-width="1.600"/><path d="M3.800 2h9.700l-2.500 3 2.500 3H3.800z" fill="#D8453A" stroke="#8F231B" stroke-width=".6"/>`),
  forum: svg(`<path d="M1 2h10v7H5l-2.500 2.500V9H1z" fill="#fff" stroke="#4F7BB6"/><path d="M6 10.500h3.500l3 2.500v-2.500H15V5h-2.500" fill="#DEEBF9" stroke="#4F7BB6"/>`),
  enquete: svg(`<path d="M1 14.500h14" stroke="#5E6F86"/><rect x="2" y="8" width="3" height="6" fill="#5AA86A"/><rect x="6.500" y="3" width="3" height="11" fill="#4F86CF"/><rect x="11" y="6" width="3" height="8" fill="#F0A91F"/>`),
  evento: svg(`<rect x="1.500" y="3" width="13" height="11.500" rx="1" fill="#fff" stroke="#7A8798"/><rect x="1.500" y="3" width="13" height="3.500" fill="#D8453A"/><path d="M4.500 1.500v3M11.500 1.500v3" stroke="#46566C" stroke-width="1.300"/><path d="M4 9h2M7 9h2M10 9h2M4 12h2M7 12h2" stroke="#7A8798"/>`),
  fixado: svg(`<path d="M9.500 1.500l5 5-2 .5-2.500 2.500-.5 3-6-6 3-.5L9 3.500z" fill="#D8453A" stroke="#8F231B" stroke-width=".6"/><path d="M6 10l-4 4.500" stroke="#46566C" stroke-width="1.300"/>`),
  trancado: svg(`<rect x="3" y="7" width="10" height="7.500" rx="1" fill="#F6C75B" stroke="#8A6412" stroke-width=".7"/><path d="M5 7V5a3 3 0 0 1 6 0v2" fill="none" stroke="#7A8798" stroke-width="1.500"/>`),
  sorte: svg(`<g fill="#4FAE5B" stroke="#22702D" stroke-width=".5"><circle cx="5.300" cy="5.300" r="3"/><circle cx="10.700" cy="5.300" r="3"/><circle cx="5.300" cy="10.300" r="3"/><circle cx="10.700" cy="10.300" r="3"/></g><path d="M8 8c.5 3 1.500 5 3.500 7" fill="none" stroke="#22702D" stroke-width="1.300"/>`),
  paqueras: svg(`${HEART} fill="#F277B0" stroke="#A81F66" stroke-width=".7"/><path d="M1 14L15 2M12 2h3v3" fill="none" stroke="#46566C" stroke-width="1.100"/>`),
  grupos: svg(`<rect x="2" y="1.500" width="12" height="13" rx="1" fill="#fff" stroke="#7A8798"/><path d="M4.500 5h1M4.500 8h1M4.500 11h1" stroke="#4F86CF" stroke-width="1.400"/><path d="M7.500 5H12M7.500 8H12M7.500 11H12" stroke="#7A8798"/>`),
  anonimo: svg(`<path d="M2 7h12l-2-1-1-4H5L4 6z" fill="#46566C"/><circle cx="5" cy="10" r="2.200" fill="#DEEBF9" stroke="#46566C"/><circle cx="11" cy="10" r="2.200" fill="#DEEBF9" stroke="#46566C"/><path d="M7.200 10h1.600" stroke="#46566C"/>`),
  aniversario: svg(`<rect x="2" y="8" width="12" height="6" rx="1" fill="#F7B7D2" stroke="#A81F66" stroke-width=".6"/><path d="M2 10c1.500 1.500 2.500 1.500 4 0s2.500-1.500 4 0 2.500 1.500 4 0" fill="none" stroke="#fff" stroke-width="1.200"/><path d="M8 4v4" stroke="#4F86CF" stroke-width="1.500"/><path d="M8 1c1.200 1.300 1.200 2.300 0 3-1.200-.7-1.200-1.700 0-3z" fill="#F29B30"/>`),
  sair: svg(`<rect x="2" y="1.500" width="8" height="13" fill="#C9A56B" stroke="#7A5530" stroke-width=".8"/><circle cx="8" cy="8" r=".9" fill="#7A5530"/><path d="M11 8h4M13 6l2 2-2 2" fill="none" stroke="#2E8B3D" stroke-width="1.500"/>`),
  equipe: svg(`<path d="M8 1l6 2v5c0 3.500-2.500 6-6 7-3.500-1-6-3.500-6-7V3z" fill="#4F7BB6" stroke="#2B4A7A" stroke-width=".7"/><path d="M5 8l2.200 2.200L11.500 6" fill="none" stroke="#fff" stroke-width="1.600"/>`),
} as const;

export type PixIconName = keyof typeof PIX_ICONS;
