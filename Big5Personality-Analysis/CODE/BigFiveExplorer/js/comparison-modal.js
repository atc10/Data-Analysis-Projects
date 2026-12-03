
/* =========================================================
   Country Comparison Modal Popup
 ========================================================= */


/**
 * Stores references to the modal elements
 */
const comparisonModalState = {
    overlay: null,
    content: null,
    previouslyFocusedElement: null
};


/** =========================================================
 * initializeComparisonModal
 * =========================================================
 * Creates the modal popup panel once and attaches it to the document
 *
 * The modal popup remains hidden until a country is selected
 */
function initializeComparisonModal() {

    // Prevent duplicate modal creation
    if (comparisonModalState.overlay) {
        return;
    }


    /* -----------------------------------------------------
       Overlay
      ----------------------------------------------------- */
    const overlay = d3.select("body")
        .append("div")
        .attr("id", "comparison-modal")
        .attr("class", "comparison-modal-overlay")
        .attr("role", "dialog")
        .attr("aria-modal", "true")
        .attr("aria-labelledby", "comparison-modal-title")
        .attr("hidden", true);

    /* -----------------------------------------------------
      Modal Container
     ----------------------------------------------------- */

    const modal = overlay
        .append("div")
        .attr("class", "comparison-modal-content")
        .attr("tabindex", "-1");

    /* -----------------------------------------------------
       Header
     ----------------------------------------------------- */

    const header = modal
        .append("div")
        .attr("class", "comparison-modal-header");

    header
        .append("h2")
        .attr("id", "comparison-modal-title")
        .text("Country Comparison");

    header
        .append("button")
        .attr("type", "button")
        .attr("class", "comparison-modal-close")
        .attr("aria-label", "Close comparison")
        .text("×")
        .on("click", closeComparisonModal);

    /* -----------------------------------------------------
      Modal Body
     ----------------------------------------------------- */

    comparisonModalState.content = modal
        .append("div")
        .attr("id", "comparison-modal-body");

    /* -----------------------------------------------------
    Event Handlers
    ----------------------------------------------------- */

    // Close/Hide when clicking outside the modal content
    overlay.on("click", function (event) {

        if (event.target === overlay.node()) {
            closeComparisonModal();
        }

    });

    // Handle Escape and keep keyboard focus inside
    overlay.on("keydown", function (event) {

        if (event.key === "Escape") {
            event.preventDefault();
            closeComparisonModal();
            return;
        }

        if (event.key !== "Tab") {
            return;
        }

        const focusable = Array.from(
            modal.node().querySelectorAll(
                'button:not([disabled]), [href], ' +
                'input:not([disabled]), select:not([disabled]), ' +
                '[tabindex]:not([tabindex="-1"])'
            )
        );

        if (focusable.length === 0) {
            event.preventDefault();
            modal.node().focus();
            return;
        }

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (event.shiftKey &&
            document.activeElement === first) {

            event.preventDefault();
            last.focus();

        } else if (!event.shiftKey &&
            document.activeElement === last) {

            event.preventDefault();
            first.focus();
        }

    });

    comparisonModalState.overlay = overlay;

}



/** =========================================================
 * openComparisonModal
 * =========================================================
 * Opens the modal for a selected country comparison
 *
 * @param {Object} comparison - Comparison result record
 */
function openComparisonModal(comparison) {

    if (!comparisonModalState.overlay) {
        initializeComparisonModal();
    }

    comparisonModalState.previouslyFocusedElement =
        document.activeElement;

    const overlay = comparisonModalState.overlay;
    const body = comparisonModalState.content;


    /* -----------------------------------------------------
      Update Modal Content
    ----------------------------------------------------- */

    body.selectAll("*").remove();

    // Identify the reference country and selected trait
    const referenceCountry = BigFiveData.countryTraits.find(
        country =>
            country.country_code === similarityState.referenceCountry
    );

    const selectedTrait = SIMILARITY_TRAITS.find(
        trait => trait.key === similarityState.selectedTrait
    );

    // Validate the comparison 
    if (!referenceCountry || !selectedTrait) {
        body.append("p")
            .text("The selected comparison is unavailable.");
        return;
    }

    /* -----------------------------------------------------
     Comparison Heading
    ----------------------------------------------------- */

    comparisonModalState.overlay
        .select("#comparison-modal-title")
        .text(
            `${referenceCountry.country_name} vs. ${comparison.countryName}`
        );

    body.append("p")
        .attr("class", "comparison-trait-label")
        .text(`${selectedTrait.label} — Question-Level Comparison`);

    /* -----------------------------------------------------
     Comparison Summary
    ----------------------------------------------------- */

    const summary = body.append("div")
        .attr("class", "comparison-summary");

    summary.append("p")
        .text(
            `${referenceCountry.country_name}: ` +
            `${referenceCountry[selectedTrait.key].toFixed(3)} ` +
            `(${referenceCountry.respondent_count.toLocaleString()} respondents)`
        );

    summary.append("p")
        .text(
            `${comparison.countryName}: ` +
            `${comparison.traitAverage.toFixed(3)} ` +
            `(${comparison.respondentCount.toLocaleString()} respondents)`
        );

    summary.append("p")
        .text(
            `Overall Score Difference: ` +
            comparison.traitDifference.toFixed(3)
        );

    summary.append("p")
        .text(
            `Average Question Difference: ` +
            comparison.meanAbsoluteDifference.toFixed(3)
        );

    /* -----------------------------------------------------
     Question-Level Comparison Chart
    ----------------------------------------------------- */

    body.append("h3")
        .text("Individual Question Scores");

    /* -----------------------------------------------------
     Largest Question Difference Summary
    ----------------------------------------------------- */

    // Identify the question with the greatest difference
    // between the two countries' average scored responses
    const largestItemDifference = comparison.largestDifference;

    body.append("p")
        .attr("class", "comparison-question-note")
        .text(
            `Largest question difference: ` +
            `${largestItemDifference.questionCode} ` +
            `(${largestItemDifference.absoluteDifference.toFixed(3)} points). ` +
            `The corresponding question code is bold in the chart.`
        );

    // Create a dedicated container for the chart
    const chartContainer = body.append("div")
        .attr("class", "comparison-chart-container");

    // Render the paired question-level bars
    renderComparisonChart(
        chartContainer,
        comparison.itemDifferences,
        referenceCountry.country_name,
        comparison.countryName
    );


    /* -----------------------------------------------------
     Questionnaire Reference
    ----------------------------------------------------- */

    // Provide full question wording
    const questionReference = body
        .append("div")
        .attr("class", "comparison-question-reference");

    questionReference
        .append("h3")
        .text("Question Reference");

    questionReference
        .append("p")
        .attr("class", "comparison-question-note")
        .text(
            "Scores represent average responses on a 1–5 scale. " +
            "Reverse-keyed questions have already been adjusted " +
            "so that higher scores consistently indicate more " +
            "of the selected personality trait."
        );

    // Display questions in their original questionnaire order.
    const sortedQuestions = [...comparison.itemDifferences]
        .sort((a, b) => {
            const aNumber = Number(a.questionCode.match(/\d+$/)?.[0] ?? 0);
            const bNumber = Number(b.questionCode.match(/\d+$/)?.[0] ?? 0);

            return aNumber - bNumber;
        });

    const questionList = questionReference
        .append("dl")
        .attr("class", "comparison-question-list");

    const questionEntries = questionList
        .selectAll(".comparison-question-entry")
        .data(sortedQuestions)
        .join("div")
        .attr("class", "comparison-question-entry");


    /* -----------------------------------------------------
    Question Code and Reverse-Keyed Indicator
    ----------------------------------------------------- */

    // Create the question-code container
    const questionLabels = questionEntries
        .append("dt");

    // Display the question code
    questionLabels
        .append("span")
        .text(item => item.questionCode);

    // Identify questions that were reverse-keyed
    // Note: Assumes that scores have already been adjusted in the loaded data
    questionLabels
        .filter(item => item.isReverse)
        .append("span")
        .attr("class", "comparison-reverse-indicator")
        .attr("title", "This question was reverse-keyed during scoring.")
        .text("Reverse-keyed");


    questionEntries
        .append("dd")
        .text(item => item.questionText);



    /* -----------------------------------------------------
     Display Modal
    ----------------------------------------------------- */

    overlay.attr("hidden", null);

    document.body.classList.add("comparison-modal-open");

    overlay.select(".comparison-modal-close")
        .node()
        .focus();

}


/** =========================================================
 * closeComparisonModal
 * =========================================================
 * Hides the modal and restores keyboard focus to the
 * element that opened it
 */
function closeComparisonModal() {

    if (!comparisonModalState.overlay) {
        return;
    }

    comparisonModalState.overlay.attr("hidden", true);

    document.body.classList.remove("comparison-modal-open");

    const previous =
        comparisonModalState.previouslyFocusedElement;

    if (previous && previous.isConnected) {
        previous.focus();
    }

}


/** =========================================================
 * renderComparisonChart
 * =========================================================
 * Renders paired horizontal bars for the ten questions
 * belonging to the selected personality trait
 *
 * Both countries use the same 1–5 response scale
 *
 * @param {d3.Selection} container - Chart container
 * @param {Array<Object>} items - Question comparison data
 * @param {string} referenceName - Reference country name
 * @param {string} comparisonName - Comparison country name
 */
function renderComparisonChart(
    container,
    items,
    referenceName,
    comparisonName
) {

    /* -----------------------------------------------------
      Chart Configuration
     ----------------------------------------------------- */

    const margin = {
        top: 35,
        right: 110,
        bottom: 60,
        left: 80
    };

    const width = 900;
    const rowHeight = 48;

    const height =
        items.length * rowHeight +
        margin.top +
        margin.bottom;

    const innerWidth =
        width - margin.left - margin.right;

    const innerHeight =
        height - margin.top - margin.bottom;

    const barHeight = 14;

    /* -----------------------------------------------------
       Chart Scales
       ----------------------------------------------------- */

    const xScale = d3.scaleLinear()
        .domain([1, 5])
        .range([0, innerWidth]);

    const yScale = d3.scaleBand()
        .domain(items.map(item => item.questionCode))
        .range([0, innerHeight])
        .padding(0.2);

    /* -----------------------------------------------------
       SVG Container
       ----------------------------------------------------- */

    const svg = container
        .append("svg")
        .attr("class", "comparison-chart")
        .attr("viewBox", `0 0 ${width} ${height}`)
        .attr("role", "img")
        .attr(
            "aria-label",
            `Question-level personality score comparison: ` +
            `${referenceName} and ${comparisonName}`
        );

    const chart = svg.append("g")
        .attr(
            "transform",
            `translate(${margin.left},${margin.top})`
        );

    /* -----------------------------------------------------
     Country Legend
    ----------------------------------------------------- */

    // Use the same colors defined in charts.css
    const legendItems = [
        {
            label: referenceName,
            color: "#3978b7"
        },
        {
            label: comparisonName,
            color: "#e49a43"
        }
    ];

    // Put the legend above the chart
    const legend = container
        .insert("div", "svg")
        .attr("class", "comparison-chart-legend");

    // Create one legend entry for each country
    const legendEntries = legend
        .selectAll(".comparison-legend-item")
        .data(legendItems)
        .join("div")
        .attr("class", "comparison-legend-item");

    // Add a colored square
    legendEntries
        .append("span")
        .attr("class", "comparison-legend-color")
        .style("background-color", item => item.color);

    // Add the country name
    legendEntries
        .append("span")
        .text(item => item.label);


    /* -----------------------------------------------------
     Axes and Gridlines
    ----------------------------------------------------- */

    const xAxis = d3.axisBottom(xScale)
        .ticks(4)
        .tickFormat(d3.format(".0f"));

    const yAxis = d3.axisLeft(yScale)
        .tickSize(0);

    chart.append("g")
        .attr("class", "comparison-grid")
        .call(
            d3.axisBottom(xScale)
                .ticks(4)
                .tickSize(innerHeight)
                .tickFormat("")
        );

    // Display question codes on the vertical axis
    const questionAxis = chart.append("g")
        .attr("class", "comparison-y-axis")
        .call(yAxis);

    // Remove the vertical axis line
    questionAxis.select(".domain").remove();

    // Visually distinguish questions with the largest absolute difference
    // Multiple questions are emphasized if their differences tie
    const largestQuestionDifference = d3.max(
        items,
        item => item.absoluteDifference
    );

    questionAxis
        .selectAll(".tick text")
        .filter(function (questionCode) {

            const item = items.find(
                question => question.questionCode === questionCode
            );

            return item &&
                Math.abs(
                    item.absoluteDifference - largestQuestionDifference
                ) < 1e-9;

        })
        .attr("class", "comparison-largest-question-label");

    chart.append("g")
        .attr("class", "comparison-x-axis")
        .attr("transform", `translate(0,${innerHeight})`)
        .call(xAxis);

    /* -----------------------------------------------------
     Horizontal Axis Label
    ----------------------------------------------------- */

    // Describe the scoring scale used for both countries.
    chart.append("text")
        .attr("class", "comparison-x-axis-label")
        .attr("x", innerWidth / 2)
        .attr("y", innerHeight + 38)
        .attr("text-anchor", "middle")
        .attr("font-size", "13px")
        .attr("fill", "currentColor")
        .text("Average Scored Response (1–5)");

    /* -----------------------------------------------------
     Question Groups
    ----------------------------------------------------- */

    const questionGroups = chart
        .selectAll(".comparison-question-group")
        .data(items)
        .join("g")
        .attr("class", "comparison-question-group")
        .attr(
            "transform",
            item => `translate(0,${yScale(item.questionCode)})`
        );

    const groupHeight = yScale.bandwidth();

    /* -----------------------------------------------------
     Highlight Largest Question Difference
    ----------------------------------------------------- */

    // Identify the question with the greatest difference
    // between the two countries' average scored responses
    const largestDifference = d3.max(
        items,
        item => item.absoluteDifference
    );


    /* -----------------------------------------------------
     Reference Country Bars
    ----------------------------------------------------- */

    questionGroups
        .append("rect")
        .attr("class", "comparison-bar-reference")
        .attr("x", 0)
        .attr("y", groupHeight / 2 - barHeight - 2)
        .attr("width", item =>
            xScale(item.referenceAverage) - xScale(1)
        )
        .attr("height", barHeight)
        .append("title")
        .text(item =>
            `${referenceName}: ${item.referenceAverage.toFixed(3)}`
        );

    /* -----------------------------------------------------
     Comparison Country Bars
     ----------------------------------------------------- */

    questionGroups
        .append("rect")
        .attr("class", "comparison-bar-selected")
        .attr("x", 0)
        .attr("y", groupHeight / 2 + 2)
        .attr("width", item =>
            xScale(item.comparisonAverage) - xScale(1)
        )
        .attr("height", barHeight)
        .append("title")
        .text(item =>
            `${comparisonName}: ${item.comparisonAverage.toFixed(3)}`
        );

    /* -----------------------------------------------------
     Question Tooltips
     ----------------------------------------------------- */

    questionGroups
        .append("title")
        .text(item =>
            `${item.questionCode}: ${item.questionText}\n` +
            `${referenceName}: ${item.referenceAverage.toFixed(3)}\n` +
            `${comparisonName}: ${item.comparisonAverage.toFixed(3)}\n` +
            `Absolute Difference: ${item.absoluteDifference.toFixed(3)}`
        );


    /* -----------------------------------------------------
     Question Difference Labels
    ----------------------------------------------------- */

    // Reserve space to the right of the chart bars
    const differenceLabelX = innerWidth + 20;

    // Difference heading
    chart.append("text")
        .attr("class", "comparison-difference-heading")
        .attr("x", differenceLabelX)
        .attr("y", -12)
        .attr("text-anchor", "start")
        .text("|Difference|");

    // Display the absolute difference for each question
    questionGroups
        .append("text")
        .attr("class", item => {

            // Emphasize the largest difference, including ties
            const isLargest =
                Math.abs(
                    item.absoluteDifference - largestQuestionDifference
                ) < 1e-9;

            return isLargest
                ? "comparison-difference-label comparison-difference-largest"
                : "comparison-difference-label";

        })
        .attr("x", differenceLabelX)
        .attr("y", groupHeight / 2)
        .attr("dominant-baseline", "middle")
        .attr("text-anchor", "start")
        .text(item => item.absoluteDifference.toFixed(3));


}

