// 根据 world.danger 输出阶段性描述
export function getDangerDescription(danger: number): string {
  if (danger === 0) {
    return '世界显得平静，没有明显的威胁。';
  } else if (danger <= 3) {
    return '空气中偶尔传来不安的气息，但一切似乎还在掌控之中。';
  } else if (danger <= 6) {
    return '危险的气息逐渐增强，你开始感到压力。';
  } else if (danger <= 9) {
    return '威胁正在逼近，每一步都需要格外小心。';
  } else if (danger <= 12) {
    return '危险无处不在，死亡的气息笼罩着一切。';
  } else {
    return '世界已经陷入极度危险的状态，生存变得异常艰难。';
  }
}

