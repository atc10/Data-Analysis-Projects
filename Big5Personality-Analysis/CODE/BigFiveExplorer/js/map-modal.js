
/* =========================================================
   World Map — Country Details Modal
   https://developer.mozilla.org/en-US/docs/Web/API/HTMLDialogElement/showModal
   ========================================================= */


/** =========================================================
 * initializeWorldMapModal
 * =========================================================
 * Initializes country detail modal popup panel
 */

function initializeWorldMapModal() {

    const dialog = document.getElementById("world-map-modal");
    const closeButton = document.getElementById("world-map-modal-close");

    if (!dialog || !closeButton) {
        console.error("World Map modal elements not found.");
        return;
    }

    closeButton.addEventListener("click", () => {
        dialog.close();
    });

    // Close when clicking the background layer, but not the panel content
    dialog.addEventListener("click", event => {

        if (event.target === dialog) {
            dialog.close();
        }

    });

}


/** =========================================================
 * showWorldMapCountryProfile
 * =========================================================
 * Displays a country's five personality trait averages
 *
 * @param {Object} country - Record from country_traits.csv
 */

function showWorldMapCountryProfile(country) {

    const dialog = document.getElementById("world-map-modal");
    const content = d3.select("#world-map-modal-content");

    if (!dialog || !country) {
        return;
    }

    // Remove any previously displayed country profile
    content.selectAll("*").remove();

    // Display the country name in the modal heading
    d3.select("#world-map-modal-heading")
        .text(country.country_name);

    // Display the respondent count
    content.append("p")
        .attr("class", "world-map-profile-respondents")
        .text(
            `Respondents: ${country.respondent_count.toLocaleString()}`
        );

    // Create one row for each Big Five personality trait
    const traitRows = content
        .append("div")
        .attr("class", "world-map-profile-traits")
        .selectAll(".world-map-profile-trait")
        .data(MAP_TRAITS)
        .join("div")
        .attr("class", "world-map-profile-trait");

    traitRows.append("div")
        .attr("class", "world-map-profile-trait-header")
        .each(function (trait) {

            const header = d3.select(this);

            header.append("span")
                .text(trait.label);

            const score = country[trait.key];

            header.append("span")
                .attr("class", "world-map-profile-score")
                .text(
                    Number.isFinite(score)
                        ? score.toFixed(3)
                        : "N/A"
                );

        });

    // Draw horizontal bars using the questionnaire scale
    traitRows.append("div")
        .attr("class", "world-map-profile-track")
        .append("div")
        .attr("class", "world-map-profile-bar")
        .style("width", trait => {

            const score = country[trait.key];

            if (!Number.isFinite(score)) {
                return "0%";
            }

            const percentage =
                Math.max(0, Math.min(100, (score - 1) / 4 * 100));

            return `${percentage}%`;

        });

    // Show disclaimer about the survey data
//    content.append("p")
 //       .attr("class", "world-map-profile-note")
 //       .text(
 //           "Scores are averages from voluntary survey respondents " +
 //           "and are not nationally representative."
 //       );

    // Open the modal.
    if (!dialog.open) {
        dialog.showModal();
    }

}
