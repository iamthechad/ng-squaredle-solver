describe('Squaredle Solver', () => {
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
