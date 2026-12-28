describe('Squaredle Solver', () => {
  it('focuses the board from its label and reports missing or undersized boards', () => {
    cy.visit('./');
    cy.contains('label', 'Board rows').click();
    cy.get('input').should('have.focus').type('{enter}');
    cy.contains('Board value is required');
    cy.get('input').type('ab-cd{enter}');
    cy.contains('Minimum board size is 3');
  });

  it('opens and closes the About dialog', () => {
    cy.visit('./');
    cy.get('mt-about button').click();
    cy.contains('[role="dialog"]', 'What is this?').should('be.visible');
    cy.contains('[role="dialog"] button', 'OK').click();
    cy.get('[role="dialog"]').should('not.exist');
  });

  it('rejects a malformed board, solves a known puzzle and resets on reload', () => {
    cy.visit('./');
    cy.contains('h1', 'Squaredle Solver');
    cy.get('input').type('abc-def-gh{enter}');
    cy.contains('Board is not a square');
    cy.get('.results').should('not.exist');

    cy.get('input').clear();
    cy.get('input').type('ccea-otor-bbsn-leve{enter}');
    cy.contains('.results h3', '150 words');
    cy.contains('.results p', /\bstone\b/i);
    cy.reload();
    cy.get('input').should('have.value', '');
    cy.get('.results').should('not.exist');
  });
});
