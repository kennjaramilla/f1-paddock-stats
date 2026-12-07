describe('Circuits', () => {
  beforeEach(() => cy.login('viewer'));

  it('filters and opens a circuit', () => {
    cy.visit('/circuits');
    cy.get('[data-testid=circuit-search]').type('monaco');
    cy.location('search').should('contain', 'q=monaco');
    cy.contains('1 circuits').should('exist');
    cy.contains('a', 'Circuit de Monaco').click();
    cy.contains('h1', 'Circuit de Monaco');
    cy.contains('h2', 'Every winner');
    cy.contains('Pole to win');
    cy.get('[data-cy=csv-download]')
      .should('have.attr', 'aria-label', 'Download winners at Circuit de Monaco as CSV')
      .invoke('attr', 'href')
      .then((href) => cy.request(String(href)).its('body').should('contain', 'Season,Round,Race,Winner'));
    cy.checkPageA11y();
  });

  it('handles empty results', () => {
    cy.visit('/circuits?q=atlantis');
    cy.contains('No circuits found').should('be.visible');
  });
});

describe('Drivers', () => {
  beforeEach(() => cy.login('viewer'));

  it('opens a driver career page', () => {
    cy.visit('/drivers?q=verstappen');
    cy.contains('a', 'Max Verstappen').click();
    cy.contains('h1', 'Max Verstappen');
    cy.contains('Championship finish by season');
    cy.checkPageA11y();
  });

  it('shows where a driver goes well, best circuit first', () => {
    cy.visit('/drivers/hamilton');
    cy.contains('h2', 'Track record');
    cy.get('[data-cy=track-record] > li').should('have.length', 8).first().should('contain', 'Silverstone Circuit').and('contain', '8 wins');
    cy.get('[data-cy=track-record] > li').first().find('[aria-label^="2014: 1st"]').should('have.text', '1');
    cy.get('[data-cy=track-record-toggle]').click().should('have.attr', 'aria-expanded', 'true');
    cy.get('[data-cy=track-record] > li').should('have.length.greaterThan', 8);
    cy.checkPageA11y();
    cy.contains('[data-cy=track-record] a', 'Silverstone Circuit').click();
    cy.contains('h1', 'Silverstone Circuit');
  });
});
