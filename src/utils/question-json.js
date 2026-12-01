// What a HOST may see of a question. Players must never get correct_choice.
function toJson(question) {
  return {
    id: question.question_id,
    session_id: question.session_id,
    location_id: question.location_id,
    question_text: question.question_text,
    choice_a: question.choice_a,
    choice_b: question.choice_b,
    choice_c: question.choice_c,
    choice_d: question.choice_d,
    correct_choice: question.correct_choice,
    picture: question.picture,
  };
}

module.exports = { toJson };
