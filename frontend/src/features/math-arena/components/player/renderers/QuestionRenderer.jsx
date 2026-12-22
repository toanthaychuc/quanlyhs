import React from 'react';
import McqRenderer from './McqRenderer';
import ShortAnswerRenderer from './ShortAnswerRenderer';
import SwipeTrueFalseRenderer from './SwipeTrueFalseRenderer';
import OrderingStepsRenderer from './OrderingStepsRenderer';
import SpotMistakeRenderer from './SpotMistakeRenderer';
import SpeedMatchRenderer from './SpeedMatchRenderer';
import EliminationDrillRenderer from './EliminationDrillRenderer';
import DragDropSlotsRenderer from './DragDropSlotsRenderer';
import BucketSortingRenderer from './BucketSortingRenderer';
import CounterexampleRenderer from './CounterexampleRenderer';
import ScaffoldedWordRenderer from './ScaffoldedWordRenderer';
import NoiseFilterRenderer from './NoiseFilterRenderer';

export default function QuestionRenderer({
  question,
  value,
  onChange,
  disabled,
  isChecked,
  gradeResult,
  onSubmitTrigger,
  onTimeoutAutoSubmit,
}) {
  if (!question) return null;

  const props = {
    question,
    value,
    onChange,
    disabled,
    isChecked,
    gradeResult,
    onSubmitTrigger,
    onTimeoutAutoSubmit,
  };

  switch (question.type) {
    case 'mcq':
      return <McqRenderer {...props} />;
    case 'short_answer':
      return <ShortAnswerRenderer {...props} />;
    case 'swipe_true_false':
      return <SwipeTrueFalseRenderer {...props} />;
    case 'ordering_steps':
      return <OrderingStepsRenderer {...props} />;
    case 'spot_the_mistake':
      return <SpotMistakeRenderer {...props} />;
    case 'speed_match':
      return <SpeedMatchRenderer {...props} />;
    case 'elimination_drill':
      return <EliminationDrillRenderer {...props} />;
    case 'drag_drop_slots':
      return <DragDropSlotsRenderer {...props} />;
    case 'bucket_sorting':
      return <BucketSortingRenderer {...props} />;
    case 'counterexample_hunter':
      return <CounterexampleRenderer {...props} />;
    case 'scaffolded_word_problem':
      return <ScaffoldedWordRenderer {...props} />;
    case 'noise_filter_sufficiency':
      return <NoiseFilterRenderer {...props} />;
    default:
      return (
        <div className="arena-unsupported-type">
          Dạng câu hỏi chưa hỗ trợ: <code>{question.type}</code>
        </div>
      );
  }
}
