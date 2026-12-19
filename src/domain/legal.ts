import { TERMS_VERSION } from "./auth-rules";

export const LEGAL_OWNER = "Luis Felipe";
export const LEGAL_CONTACT = "luisfelipe.vs@gmail.com";

export interface LegalSection {
  title: string;
  paragraphs: string[];
}

export interface LegalDocument {
  title: string;
  version: string;
  sections: LegalSection[];
}

export const TERMS: LegalDocument = {
  title: "Termos de uso",
  version: TERMS_VERSION,
  sections: [
    {
      title: "1. O que é o Friend Mesh",
      paragraphs: [
        `O Friend Mesh é uma rede social com perfis, scraps, depoimentos, comunidades, fotos, vídeos e mensagens. Ele é oferecido por ${LEGAL_OWNER}.`,
        "Ao criar uma conta, você concorda com estes termos. Se não concordar, não use o Friend Mesh.",
      ],
    },
    {
      title: "2. Só para maiores de 18 anos",
      paragraphs: [
        "O Friend Mesh é só para quem tem 18 anos ou mais. Você informa a data de nascimento verdadeira ao criar a conta, e podemos pedir uma comprovação de idade.",
        "Contas de menores de 18 anos são fechadas. Se você souber de uma, denuncie pelo botão \"denunciar\" do perfil.",
      ],
    },
    {
      title: "3. Sua conta",
      paragraphs: [
        "O Friend Mesh é só por convite: para criar a conta, você precisa de um link de quem já está aqui. Cada conta tem um link de convite, que serve para 3 pessoas; depois disso, ela não convida mais ninguém. Quem entra pelo seu link vira seu amigo.",
        "Você precisa de um e-mail válido e de uma senha. Mantenha a senha em segredo: você responde pelo que for feito com a sua conta.",
        "Escolha um @ único e use um nome que não se passe por outra pessoa nem pela equipe do Friend Mesh.",
        "Você pode excluir a conta a qualquer momento em Configurações.",
      ],
    },
    {
      title: "4. O que você publica",
      paragraphs: [
        "O que você escreve e as fotos que envia continuam sendo seus. Você nos autoriza a guardar e mostrar esse conteúdo para as pessoas que podem vê-lo, só para o Friend Mesh funcionar.",
        "Publique só o que você tem direito de publicar. Antes de enviar uma foto com outras pessoas, confirme que elas concordam.",
        "Em comunidades que aceitam mensagens anônimas, seu nome não aparece para ninguém, nem para o dono. A equipe do Friend Mesh só vê o autor se houver denúncia.",
      ],
    },
    {
      title: "5. O que não pode",
      paragraphs: [
        "Não é permitido: ofender, ameaçar ou perseguir alguém; publicar conteúdo de ódio, violência, nudez ou sexo; expor dados de outra pessoa; enganar, aplicar golpe ou enviar propaganda em massa; violar a lei ou o direito de outra pessoa.",
        "Também não é permitido acessar contas de outras pessoas, sobrecarregar o serviço ou coletar dados dos perfis de forma automática.",
      ],
    },
    {
      title: "6. Denúncias e suspensão",
      paragraphs: [
        "Todo perfil, scrap, foto, comunidade e mensagem tem um botão de denúncia. A equipe lê cada uma e pode apagar o conteúdo ou suspender a conta. Quem foi denunciado não fica sabendo quem denunciou.",
        `Se a sua conta foi suspensa e você acha que foi engano, escreva para ${LEGAL_CONTACT}.`,
      ],
    },
    {
      title: "7. Comunidades",
      paragraphs: [
        "Quem cria uma comunidade cuida dela: escolhe quem entra, nomeia moderadores e apaga o que foge das regras. Se a conta do dono for excluída, a comunidade passa para o moderador ou o membro mais antigo.",
      ],
    },
    {
      title: "8. Disponibilidade",
      paragraphs: ["Fazemos o possível para o Friend Mesh funcionar sempre, mas ele pode ficar fora do ar ou mudar. Guarde uma cópia das fotos que são importantes para você."],
    },
    {
      title: "9. Gratuito",
      paragraphs: ["O Friend Mesh é gratuito para todos. Nada é cobrado de quem usa."],
    },
    {
      title: "10. Mudanças e contato",
      paragraphs: [
        "Se estes termos mudarem, avisaremos no Friend Mesh. Continuar usando depois do aviso significa aceitar a nova versão.",
        `Dúvidas: ${LEGAL_CONTACT}. Estes termos seguem as leis do Brasil.`,
      ],
    },
    {
      title: "11. Créditos",
      paragraphs: [
        "Os desenhos prontos de foto são do estilo \"Fun Emoji\" do DiceBear, uma adaptação do Fun Emoji Set de Davis Uche, sob a licença CC BY 4.0 (creativecommons.org/licenses/by/4.0).",
        "As figurinhas animadas das mensagens são do Noto Animated Emoji, do Google, sob a licença CC BY 4.0 (creativecommons.org/licenses/by/4.0). Os sons delas vêm do Mixkit (licença gratuita do Mixkit) e do Freesound (domínio público, CC0).",
      ],
    },
  ],
};

export const PRIVACY: LegalDocument = {
  title: "Política de privacidade",
  version: TERMS_VERSION,
  sections: [
    {
      title: "1. Quem cuida dos seus dados",
      paragraphs: [`O responsável pelos seus dados é ${LEGAL_OWNER}. Contato para assuntos de privacidade: ${LEGAL_CONTACT}.`],
    },
    {
      title: "2. Quais dados guardamos",
      paragraphs: [
        "Da conta: e-mail, senha (guardada de forma protegida; nem nós conseguimos lê-la), nome, @ e data de nascimento.",
        "Do perfil: a foto e os campos que você preencher. Todos são opcionais.",
        "Do uso: scraps, depoimentos, posts do feed, mensagens, fotos, vídeos, comentários, amizades, grupos, votos, paqueras, comunidades, visitas a perfis e denúncias.",
        "Do convite: quem convidou você e os links que você gerou, com quem entrou por eles.",
        "Do aceite: a data e a versão destes documentos quando você os aceitou.",
      ],
    },
    {
      title: "3. Dados sensíveis",
      paragraphs: [
        "Religião, etnia, visão política e orientação sexual são dados sensíveis. Só preencha se quiser: ao preencher, você concorda que eles apareçam para quem você escolher. Eles começam visíveis só para amigos, e você pode mudar ou apagar quando quiser em Editar perfil.",
      ],
    },
    {
      title: "4. Quem vê o quê",
      paragraphs: [
        "Nome, @, foto, número de amigos, fãs, comunidades e depoimentos aceitos aparecem para qualquer pessoa com conta. Em cada campo do perfil você escolhe: todos, amigos ou só eu. A sua idade começa visível só para você.",
        "Sua página de scraps é aberta para quem tem conta. Em Configurações você pode deixar só para amigos, tanto para ler quanto para escrever.",
        "Os seus posts e as suas atualizações (fotos novas, comunidades, novas amizades e foto do perfil) aparecem no feed de toda a rede. Foto de álbum só para amigos aparece só para amigos. Em Configurações você tira as suas atualizações do feed.",
        "Álbuns podem ser só para amigos. Mesmo assim, quem tiver o endereço direto de uma foto consegue abri-la: ele é longo e aleatório, mas não é protegido por senha.",
        "Mensagens são só entre as duas pessoas. A equipe do Friend Mesh lê uma mensagem se quem a recebeu denunciar.",
        "Ao visitar um perfil, seu nome aparece para a pessoa por 30 dias. Para visitar sem aparecer, desligue as visitas em Configurações; nesse caso você também não vê quem visitou você.",
        "Votos de confiável, legal e sexy entram só na média, que aparece a partir de 3 votos. O Friend Mesh nunca mostra o seu voto a ninguém. Uma paquera só é revelada se a outra pessoa também marcar você.",
        "Para sair da busca e das listas de quem não é seu amigo, desligue \"Aparecer na busca\" em Configurações. Quem você bloqueia não vê você em lugar nenhum. Seu e-mail nunca aparece para ninguém.",
      ],
    },
    {
      title: "5. Para que usamos",
      paragraphs: [
        "Só para o Friend Mesh funcionar: entrar na sua conta, mostrar o que você publica, avisar de novidades, conferir a idade mínima e cuidar das denúncias.",
        "Não vendemos seus dados, não mostramos anúncios e não os usamos para outra finalidade.",
      ],
    },
    {
      title: "6. Onde ficam",
      paragraphs: [
        "No Supabase, o serviço que hospeda o Friend Mesh, que pode guardar os dados fora do Brasil. No seu aparelho ficam a sessão aberta e as suas preferências.",
        "Os vídeos são do YouTube: ao tocar para assistir, o YouTube recebe dados do seu navegador.",
        "O site fica na Vercel. Na página de entrada e na de convite, ela conta as visitas sem cookies de terceiros: página, data, cidade aproximada, tipo de aparelho e o site de onde a pessoa veio. Quem está com a conta aberta não entra nessa contagem.",
        "Se você ligar os avisos, o navegador recebe as notificações pelo serviço dele (do Google, da Apple ou da Mozilla).",
      ],
    },
    {
      title: "7. Por quanto tempo",
      paragraphs: [
        "Enquanto a sua conta existir. Visitas e atualizações são apagadas depois de 30 dias.",
        "Ao excluir a conta, apagamos perfil, scraps, depoimentos, mensagens, fotos e votos. Os tópicos que você abriu em comunidades ficam sem o seu nome e sem o texto, para não apagar as respostas dos outros. A cópia do texto de uma denúncia fica guardada pela equipe.",
      ],
    },
    {
      title: "8. Seus direitos (LGPD)",
      paragraphs: ["Você pode ver e corrigir seus dados no próprio Friend Mesh, excluir a conta em Configurações e pedir informações ou uma cópia dos seus dados pelo contato acima."],
    },
    {
      title: "9. Mudanças",
      paragraphs: ["Se esta política mudar, avisaremos no Friend Mesh antes de a mudança valer."],
    },
  ],
};
