import React from 'react';

import PropTypes from 'prop-types';

import { WikiImage } from '../../components';
import useGetExCard from '../../hooks/useGetExCard';
import useGetSenzai from '../../hooks/useGetSenzai';

// A 結晶 shown by its 潛能 icon, as the game's team screen does where room is tight: a tiny
// 結晶 portrait is hard to tell apart, while the 潛能 icon says what the 結晶 does.
export default function CrystalIcon({ id, size }) {
  const { exCard } = useGetExCard(id);
  const { filename } = useGetSenzai(exCard.senzai_1);
  return <WikiImage filename={filename} height={size} width={size} />;
}

CrystalIcon.propTypes = {
  id: PropTypes.string.isRequired,
  size: PropTypes.number,
};

// Without a size, the stylesheet sizes it.
CrystalIcon.defaultProps = {
  size: null,
};
