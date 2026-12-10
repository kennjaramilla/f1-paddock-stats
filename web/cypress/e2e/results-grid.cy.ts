describe('Results grid', () => {
  it('is locked for viewers', () => {
    cy.login('viewer');
    cy.visit('/season/2021');
    cy.get('[data-testid=results-grid-locked]').should('contain', 'Requires Analyst role');
    cy.get('[data-testid=results-grid]').should('not.exist');
  });

  it('shows every finish to analysts and highlights a driver', () => {
    cy.login('analyst');
    cy.visit('/season/2021');
    cy.get('[data-testid=results-grid] tbody tr').should('have.length', 21);
    cy.get('[data-testid=results-grid] thead th').should('have.length', 23);
    cy.get('[data-testid=results-grid] tbody tr').first().within(() => {
      cy.get('td[title="Bahrain: P2 from grid 1"]').should('contain', '2');
      cy.get('td[title="British: DNF (Collision) from grid 1"]').should('contain', 'DNF');
    });
    cy.checkPageA11y();
    cy.get('[data-testid=results-grid]').contains('button', 'HAM').click().should('have.attr', 'aria-pressed', 'true');
    cy.get('section[aria-label="Lewis Hamilton summary"]').should('be.visible');
  });
});
