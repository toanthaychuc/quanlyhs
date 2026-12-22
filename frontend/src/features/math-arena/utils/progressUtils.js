/**
 * Shared progress calculation for Math Arena lessons.
 * Always computes mastery % as (completed nodes / total nodes in the lesson).
 */

export function getTopicNodeMeta(topicId, questions = []) {
  const pub = questions.filter((q) => q.topic_id === topicId && q.status === 'published');
  const hasRole = (role) => pub.some((q) => q.metadata?.node_role === role);

  const p5 = hasRole('practice_5');
  const p6 = hasRole('practice_6');
  const p7 = hasRole('practice_7');
  const p1 = hasRole('practice_1');
  const p2 = hasRole('practice_2');
  const p3 = hasRole('practice_3');
  const p4 = hasRole('practice_4');
  const hasExtendedPack = p5 || p6 || p7 || p1 || p2 || p3 || p4;

  if (hasExtendedPack) {
    const nodeIds = [
      'stage-1',
      'formula-drill',
      ...(p5 ? ['practice_5'] : []),
      ...(p6 ? ['practice_6'] : []),
      ...(p7 ? ['practice_7'] : []),
      ...(p1 ? ['practice_1'] : []),
      ...(p2 ? ['practice_2'] : []),
      'stage-2',
      ...(hasRole('leapfrog') ? ['chest-leap'] : []),
      ...(p3 ? ['practice_3'] : []),
      'stage-3',
      ...(p4 ? ['practice_4'] : []),
      'stage-4',
    ];
    return { nodeIds, totalNodes: nodeIds.length, hasExtendedPack: true };
  }

  // Standard 4-stage lesson (counts the 4 main stages for %, matching classic path)
  const nodeIds = ['stage-1', 'stage-2', 'stage-3', 'stage-4'];
  return { nodeIds, totalNodes: nodeIds.length, hasExtendedPack: false };
}

export function getCompletedNodeSet(tMastery = {}, hasExtendedPack = false) {
  if (Array.isArray(tMastery?.completed_nodes)) {
    return new Set(tMastery.completed_nodes);
  }
  // Legacy migration fallback for records saved before completed_nodes existed
  const set = new Set();
  for (const s of tMastery?.completed_stages || []) {
    const n = Number(s);
    if (n >= 1 && n <= 4) set.add(`stage-${n}`);
  }
  if (!hasExtendedPack && tMastery?.has_master_crown) {
    set.add('stage-4');
  }
  if (hasExtendedPack && tMastery?.has_master_crown) {
    set.add('stage-4');
  }
  return set;
}

export function computeTopicProgress(topicId, tMastery = {}, questions = []) {
  const { nodeIds, totalNodes, hasExtendedPack } = getTopicNodeMeta(topicId, questions);
  const completedNodeSet = getCompletedNodeSet(tMastery, hasExtendedPack);
  const doneCount = nodeIds.filter((id) => completedNodeSet.has(id)).length;
  const percent = totalNodes > 0 ? Math.round((doneCount / totalNodes) * 100) : 0;
  return { doneCount, totalNodes, percent, hasExtendedPack, completedNodeSet };
}
