export function clockText(seconds) {
  const total = Math.max(0, Math.ceil(seconds));
  const minutes = String(Math.floor(total / 60)).padStart(2, '0');
  return `${minutes}:${String(total % 60).padStart(2, '0')}`;
}

export function missionLabel(level) {
  return `MISSÃO ${String(level.number).padStart(2, '0')}`;
}

function levelEyebrow(level) {
  return `${missionLabel(level)} ◆ ${level.name.toUpperCase()}`;
}

function opening(campaign) {
  return {
    eyebrow: levelEyebrow(campaign.level),
    title: null,
    description: null,
    action: 'Iniciar missão',
  };
}

function paused(campaign) {
  return {
    eyebrow: levelEyebrow(campaign.level),
    title: 'Pausado',
    description: 'Pressione Esc ou continue quando estiver pronto.',
    action: 'Continuar',
  };
}

function next(campaign) {
  const done = campaign.levels[campaign.index - 1];
  return {
    eyebrow: `${missionLabel(done)} CONCLUÍDA`,
    title: 'Setor livre',
    description: `Pontuação: ${campaign.banked}. Próximo setor: ${campaign.level.name}.`,
    action: 'Próxima fase',
  };
}

function retry(campaign) {
  return {
    eyebrow: `${missionLabel(campaign.level)} INTERROMPIDA`,
    title: 'Escudo esgotado',
    description: `Pontuação da campanha: ${campaign.banked}. Tente o setor de novo.`,
    action: 'Repetir fase',
  };
}

function complete(campaign) {
  return {
    eyebrow: 'TRÊS SETORES LIVRES',
    title: 'Campanha concluída',
    description: `Pontuação final: ${campaign.banked}.`,
    action: 'Jogar de novo',
  };
}

const BY_STATUS = { next, retry, complete };

export function screenModel(campaign, mission) {
  const build = BY_STATUS[campaign.status];
  if (build) return build(campaign);
  return mission.state === 'paused' ? paused(campaign) : opening(campaign);
}
