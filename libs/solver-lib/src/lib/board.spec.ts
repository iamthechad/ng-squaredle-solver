import { TestBed } from '@angular/core/testing';

import { WordService } from './word.service';
import { Board } from './board';
import { BoardAnswers } from './board-answers';
import { Trie } from './trie';

interface ExpectedWordResults {
  totaWords: number;
  wordSizeResults: Array<[number, number]>;
}

function verifyBoardAnswers(answers: BoardAnswers, expected: ExpectedWordResults): void {
  expect(answers).toBeTruthy();
  expect(answers.answerCount).toEqual(expected.totaWords);

  const wordAnswers = answers.wordSizeResults;
  const expectedWordSizeResults = expected.wordSizeResults;

  expect(wordAnswers).toHaveLength(expectedWordSizeResults.length);

  wordAnswers.forEach((result, index) => {
    const expectedResult = expectedWordSizeResults[index];

    expect(result.wordLength).toEqual(expectedResult[0]);
    expect(result.words).toHaveLength(expectedResult[1]);
  });
}

describe('Board', () => {
  let service: WordService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(WordService);
  });

  it.each(['ab-cd', 'abc-def-gh'])('returns no answers for an invalid board %s', value => {
    expect(new Board(value).buildAnswers(service)).toEqual({ answerCount: 0, wordSizeResults: [] });
  });

  it('groups unique words by ascending length and sorts each group in English alphabetical order', () => {
    const dictionary = new Trie();
    for (const word of ['zest', 'least', 'élan', 'leans', 'east']) {
      dictionary.addWord(word);
    }

    const answers = new Board('least-élans-zesty-easts-easts').buildAnswers(dictionary);

    expect(answers).toEqual({
      answerCount: 5,
      wordSizeResults: [
        { wordLength: 4, words: ['east', 'élan', 'zest'] },
        { wordLength: 5, words: ['leans', 'least'] },
      ],
    });
  });

  it('should solve a 4x4 board', () => {
    const board = new Board('ccea-otor-bbsn-leve');
    const answers = board.buildAnswers(service);

    verifyBoardAnswers(answers, {
      totaWords: 150,
      wordSizeResults: [
        [4, 72],
        [5, 47],
        [6, 20],
        [7, 8],
        [8, 2],
        [11, 1],
      ],
    });
  });
});
