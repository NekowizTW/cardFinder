import React from 'react';

import PropTypes from 'prop-types';

const SkillStringIcon = React.memo(({ idx, type, skillTypes }) => {
  // AS and EX-AS types list their effects split by ・ or ‧. An SS type is one skill even with a
  // dot: the part after it names a variant (技能充填‧連, 蓄積解放大魔術‧印(全體)).
  const flatSkills = skillTypes.flatMap((skillType) => {
    const name = skillType.replace(/【\S+】/, '');
    return type === 'ss' ? [name] : name.split(/[・‧]/);
  });

  const result = [...new Set(flatSkills)];
  return result.map((source) => {
    let wrapped = source;
    if (
      source.length >= 5
      && source.length <= 7
    ) {
      wrapped = `${source.slice(0, -2)}\n${source.slice(-2)}`;
    }
    return <div key={`slot${idx}-${type}-${source}`}>{wrapped}</div>;
  });
});

SkillStringIcon.propTypes = {
  idx: PropTypes.number.isRequired,
  type: PropTypes.oneOf(['as', 'ss', 'exas']).isRequired,
  skillTypes: PropTypes.arrayOf(PropTypes.string).isRequired,
};

export default SkillStringIcon;
