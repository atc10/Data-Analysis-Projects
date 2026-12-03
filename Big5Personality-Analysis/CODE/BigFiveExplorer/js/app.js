
/* =========================================================
  Application Initialization and Tab Navigation
  ========================================================= */

document.addEventListener("DOMContentLoaded", function () {

    const tabButtons = document.querySelectorAll(".tab-button");
    const tabPanels = document.querySelectorAll(".tab-panel");

    function activateTab(tabName) {

        // Update navigation buttons
        tabButtons.forEach(button => {
            const isActive = button.dataset.tab === tabName;

            button.classList.toggle("active", isActive);
            button.setAttribute("aria-pressed", String(isActive));
        });

        // Show the selected panel and hide the others
        tabPanels.forEach(panel => {
            const isActive = panel.id === `tab-${tabName}`;

            panel.classList.toggle("active", isActive);
            panel.hidden = !isActive;
        });
    }

    // Register tab navigation events
    tabButtons.forEach(button => {
        button.addEventListener("click", function () {
            activateTab(button.dataset.tab);
        });
    });

    // Default tab
    activateTab("map");



/** ========================================================
 *  intializeApplication
 *  ========================================================
 * Loads the datasets and verifies that they are available
 */
async function initializeApplication() {

    console.log("Initializing Big Five Personality Explorer...");

    try {

        const data = await initializeBigFiveData();

        console.log("Application data is ready.");

        console.log("Country records:", data.countryTraits.length);
        console.log("Question records:", data.countryItems.length);

        /* ------------------------------------------------------
          Initialize visualizations
          -------------------------------------------------------- */

        // Initialize the Country Rankings visualization
        initializeCountryRankings();

        // Initialize the Similar Scores visualization
        initializeSimilarScores();

        //Initialize the Question Variability visualization
        initializeQuestionVariability();

        // Initialize the World Map
        initializeWorldMap();

         // Initialize the Clustering Map
        initializeClusterMap();

                

    } catch (error) {

        console.error("Application initialization failed:", error);

    }
}

// Load the datasets
initializeApplication();

});
