import { z } from 'zod';

const text = z.string().max(5000).nullish();
const STRING_FIELDS = [
    'section', 'topic', 'question_en', 'questionEn', 'questionText', 'explanation', 'correct_answer', 'correctAnswer', 'version',
    ...['en', 'mr', 'hi'].flatMap((l) => [
        `explanation_${l}`, `explanation${l[0].toUpperCase()}${l[1]}`,
        ...['a', 'b', 'c', 'd'].flatMap((o) => [`opt_${o}_${l}`, `opt${o.toUpperCase()}${l[0].toUpperCase()}${l[1]}`]),
    ]),
    ...['mr', 'hi'].flatMap((l) => [`question_${l}`, `question${l[0].toUpperCase()}${l[1]}`]),
];
const correctIndex = z.number().int().min(0).max(3).optional();
const correctOption = z.union([z.string().max(8), z.number().int().min(0).max(3)]).optional();

/** Create/update question body: the known alias fields are typed, unknown keys are ignored by the service. */
export const questionBodySchema = z.looseObject({
    ...Object.fromEntries(STRING_FIELDS.map((key) => [key, text.optional()])),
    sr: z.number().int().optional(),
    correct_index: correctIndex,
    correctIndex,
    correct_option: correctOption,
    correctOption,
});
export const questionIdParamsSchema = z.object({ id: z.uuid() });
