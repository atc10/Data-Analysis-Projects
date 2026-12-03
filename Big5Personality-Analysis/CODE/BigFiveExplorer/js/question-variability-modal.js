
/**
 * =========================================================
 * Question Variability Modal
 * =========================================================
 *
 * Displays country-level details for a selected question.
 *
 * Look at changing comparison-modal.js if major mods required here since it is similar code
 * 
 * References:
 * https://d3js.org/d3-selection
 */

const questionVariabilityModalState = {
    overlay: null,
    content: null,
    previouslyFocusedElement: null
};

/** =========================================================
 * initializeQuestionVariabilityModal
 * =========================================================
 * Creates the modal once and attaches it to the document.
 */
function initializeQuestionVariabilityModal() {

    if (questionVariabilityModalState.overlay) {
        return;
    }

    // Modal backdrop
    const overlay = d3.select("body")
        .append("div")
        .attr("id", "question-variability-modal")
        .attr("class", "comparison-modal-overlay")
        .attr("role", "dialog")
        .attr("aria-modal", "true")
        .attr("aria-labelledby", "question-variability-modal-title")
        .attr("hidden", true);

    // Modal container
    const modal = overlay.append("div")
        .attr("class", "comparison-modal-content")
        .attr("tabindex", "-1");

    // Header
    const header = modal.append("div")
        .attr("class", "comparison-modal-header");

    header.append("h2")
        .attr("id", "question-variability-modal-title")
        .text("Question Variability");

    header.append("button")
        .attr("type", "button")
        .attr("class", "comparison-modal-close")
        .attr("aria-label", "Close question details")
        .text("×")
        .on("click", closeQuestionVariabilityModal);

    // Content area for country-level chart
    questionVariabilityModalState.content = modal
        .append("div")
        .attr("class", "question-variability-modal-body");

    // Close when clicking outside the modal
    overlay.on("click", function(event) {
        if (event.target === overlay.node()) {
            closeQuestionVariabilityModal();
        }
    });

    // Keyboard behavior
    overlay.on("keydown", function(event) {

        if (event.key === "Escape") {
            event.preventDefault();
            closeQuestionVariabilityModal();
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

    questionVariabilityModalState.overlay = overlay;
}

/** =========================================================
 * openQuestionVariabilityModal
 * =========================================================
 * Opens the modal for a selected question
 *
 * @param {Object} question
 *     Variability statistics for the selected question
 */
function openQuestionVariabilityModal(question) {

    if (!questionVariabilityModalState.overlay) {
        initializeQuestionVariabilityModal();
    }

    questionVariabilityModalState.previouslyFocusedElement =
        document.activeElement;

    const overlay = questionVariabilityModalState.overlay;
    const body = questionVariabilityModalState.content;

    // Clear any previously displayed question
    body.selectAll("*").remove();

   overlay.select("#question-variability-modal-title")
        .text(`${question.question_code} — ${question.question_text}`);


    body.append("p")
        .text(
            `Standard deviation: ${question.standard_deviation.toFixed(3)}. ` +
            `Country averages range from ${question.min.toFixed(3)} ` +
            `to ${question.max.toFixed(3)} across ` +
            `${question.country_count} countries.`
        );
    //------------------------------
    //country-level response data
    //------------------------------
    
    //Retrieve the coutnry averages for the seelcted question
    //Use the same minimum respondent threshold as the ranking

    const minRespondents = 100;
    const countryScores = BigFiveData.countryItems
        .filter(row =>
            row.question_code === question.question_code &&
            row.respondent_count >= minRespondents &&
            Number.isFinite(row.avg_scored_response)
        )
        .sort((a,b) =>
            d3.descending(
                a.avg_scored_response,
                b.avg_scored_response
            )
        );
    
    //Select the 10 highest and 10 lowest countries
    const highestCountries = countryScores.slice(0,10);
    const lowestCountries = countryScores
        .slice(-10)
        .reverse();

    //TODO: Remove  Temporary verification before rendering the chart.
    console.log(
        "Question Variability country comparison:",
        question.question_code
    );

    console.table({
        eligibleCountries: countryScores.length,
        highestCountry: highestCountries[0]?.country_name,
        highestScore: highestCountries[0]?.avg_scored_response,
        lowestCountry: lowestCountries[0]?.country_name,
        lowestScore: lowestCountries[0]?.avg_scored_response
    });
    //End Remove

    //-----------------------------------
    //highest and lowest country averages
    //-----------------------------------

    function renderCountryList(title, countries){
        const section = body.append("div").attr("class", "variability-country-section");

        section.append("h3").text(title);

        const table = section.append("table").attr("class", "variability-country-table");
        const header = table.append("thead").append("tr");

        ["Country", "Average Score", "Respondents"]
            .forEach(label => {
                header.append("th").text(label);
            });
        const rows = table.append("tbody")
            .selectAll("tr")
            .data(countries)
            .join("tr");
        
        rows.append("td").text( d => d.country_name);
        rows.append("td").text( d => d.avg_scored_response.toFixed(3));
        rows.append("td").text( d => d.respondent_count.toLocaleString());

    }

    //---------------------------------
    // Country Score Distribution
    //--------------------------------

    const distributionSection = body.append("div")
        .attr("class", "variability-distribution-section");
    
    distributionSection.append("h3").text("Distribution of Country Averages");

    distributionSection.append("p")
        .attr("class", "variability-chart-description")
        .text(
            "Shows how many countries fall within each average response interval. " +
            "Each country contributes equally, regardless of respondent count. "
        );
    
    //---------------------------------------
    //histogram 
    //---------------------------------------
    // https://d3js.org/d3-array/bin
    // https://d3js.org/d3-scale/linear

    distributionSection.append("div").attr("class", "variability-histogram")
    
    //Chart Dimensions
    const histogramWidth = 760;
    const histogramHeight = 320;

    const histogramMargin = {
        top: 20,
        right: 30,
        bottom: 55,
        left: 60
    };

    const chartWidth = histogramWidth - histogramMargin.left - histogramMargin.right;
    const chartHeight = histogramHeight - histogramMargin.top - histogramMargin.bottom;

    //Extract country average scores
    const scores = countryScores.map(
        d => d.avg_scored_response
    );

    //Horizontal scale using observed scores
    const xExtent = d3.extent(scores);

    const xScale = d3.scaleLinear()
        .domain(xExtent)
        .nice()
        .range([0, chartWidth]);
    
    //Group country scores into approx 10 intervals
    // Each score represents one country
    const bins = d3.bin()
        .domain(xScale.domain())
        .thresholds(xScale.ticks(10))(scores);
    
    // Vertical scale using the largest bin count
    const yScale = d3.scaleLinear()
        .domain([0, d3.max(bins, d => d.length)])
        .nice()
        .range([chartHeight, 0]);
    
    //SVG
    const svg = distributionSection
        .select(".variability-histogram")
        .append("svg")
        .attr("viewBox", `0 0 ${histogramWidth} ${histogramHeight}`)
        .attr("width", "100%")
        .attr("role", "img")
        .attr(
            "aria-label",
            `Histogram of country average responses for ${question.question_code}`
        );
    
    //Chart drawing area
    const chart = svg.append("g")
        .attr(
            "transform",
            `translate(${histogramMargin.left}, ${histogramMargin.top})`
        );
    
    //histogram bars
    const bars = chart.selectAll(".variability-histogram-bar")
        .data(bins)
        .join("rect")
        .attr("class", "variability-histogram-bar")
        .attr("x", d => xScale(d.x0) + 1)
        .attr("y", d => yScale(d.length))
        .attr("width", d => Math.max(0, xScale(d.x1) - xScale(d.x0) - 2))
        .attr("height", d => chartHeight - yScale(d.length))
        .attr("fill", "#4e79a7");
    
    //Hover to display number of countries
    bars.append("title")
        .text(d =>
            `Average score: ${d.x0.toFixed(2)}–${d.x1.toFixed(2)}\n` +
            `Countries: ${d.length}`
    );

    //horizontal axis
    chart.append("g")
        .attr("transform", `translate(0,${chartHeight})`)
        .call(d3.axisBottom(xScale).ticks(10));
    
    //vertical axis: country counts
    chart.append("g")
        .call(
            d3.axisLeft(yScale)
                .ticks(6)
                .tickFormat(d3.format("d"))
        );
    
    //horizontal axis label
    svg.append("text")
        .attr("x", histogramWidth / 2)
        .attr("y", histogramHeight - 8)
        .attr("text-anchor", "middle")
        .attr("font-size", "13px")
        .text("Average Scored Response (1-5 Scale)");


    //vertical axis label
    svg.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -histogramHeight / 2)
        .attr("y", 17)
        .attr("text-anchor", "middle")
        .attr("font-size", "13px")
        .text("Number of Countries");

    //----------------------------------
    // Sorted country average chart
    //---------------------------------

    const rankingSection = body.append("div").attr("class", "variability-ranking-section");

    rankingSection.append("h3").text("Country Averages - Lowest to Highest");
    rankingSection.append("p")
        .attr("class", "variability-chart-description")
        .text(
            "Each point represents one country, ordered by its average response to the selected question"
        );
    
    //sort a copy so that original is left unchanged
    const sortedCountries = [...countryScores]
        .sort((a,b) =>
            d3.ascending(
                a.avg_scored_response,
                b.avg_scored_response
            )
        );
    
    //chart dimensions
    const rankingWidth = 760;
    const rankingHeight = 320;

    const rankingMargin = {
        top:20,
        right:30,
        bottom: 55,
        left: 60
    };

    const rankingChartWidth = rankingWidth - rankingMargin.left - rankingMargin.right;
    const rankingChartHeight = rankingHeight - rankingMargin.top - rankingMargin.bottom;

    //X-axis represents each country's position in the ranking
    const rankingX = d3.scaleLinear()
        .domain([0, sortedCountries.length - 1])
        .range([0, rankingChartWidth]);
    
    // Keep the score scale fixed across all questions
    const rankingY = d3.scaleLinear()
        .domain([1,5])
        .range([rankingChartHeight, 0]);
    
    const rankingSvg = rankingSection.append("svg")
        .attr("viewBox", `0 0 ${rankingWidth} ${rankingHeight}`)
        .attr("width", "100%")
        .attr("role", "img")
        .attr("aria-label", `Country averages sorted by score for ${question.question_code}`);
    
    const rankingChart = rankingSvg.append("g")
        .attr("transform", `translate(${rankingMargin.left},${rankingMargin.top})`);
    
    //create a line through the sorted country averages
    const rankingLine = d3.line()
        .x((d,i) => rankingX(i))
        .y(d => rankingY(d.avg_scored_response));
    
    rankingChart.append("path")
        .datum(sortedCountries)
        .attr("class", "variability-ranking-line")
        .attr("fill", "none")
        .attr("stroke", "#4e79a7")
        .attr("stroke-width", 2)
        .attr("d", rankingLine);
    
    // Draw one point for each country and provide details on hover.
    const countryPoints = rankingChart
        .selectAll(".variability-ranking-point")
        .data(sortedCountries)
        .join("circle")
        .attr("class", "variability-ranking-point")
        .attr("cx", (d, i) => rankingX(i))
        .attr("cy", d => rankingY(d.avg_scored_response))
        .attr("r", 3)
        .attr("fill", "#4e79a7");

    // Add native SVG tooltips to each country point.
    countryPoints.append("title")
        .text((d, i) =>
            `Country: ${d.country_name}\n` +
            `Rank: ${i + 1} of ${sortedCountries.length}\n` +
            `Average Score: ${d.avg_scored_response.toFixed(3)}\n` +
            `Respondents: ${d.respondent_count.toLocaleString()}`
        );
    
    //horisontal axis: country rank
    rankingChart.append("g")
        .attr("transform", `translate(0,${rankingChartHeight})`)
        .call(
            d3.axisBottom(rankingX)
                .ticks(6)
                .tickFormat(d => Math.round(d) + 1)
        );
    
    //Vertical axis: fixed 1-5 questionaire scale
    rankingChart.append("g")
        .call(d3.axisLeft(rankingY).ticks(5));
    
    //Horizontal axis label
    rankingSvg.append("text")
        .attr("x", rankingWidth / 2)
        .attr("y", rankingHeight - 8)
        .attr("text-anchor", "middle")
        .attr("font-size", "13px")
        .text("Country Rank (Lowest to Highest Average)");
        
    //Vertical axis label
    rankingSvg.append("text")
        .attr("transform", "rotate(-90)")
        .attr("x", -rankingHeight / 2)
        .attr("y", 17)
        .attr("text-anchor", "middle")
        .attr("font-size", "13px")
        .text("Average Scored Response (1-5)");

    //---------------------------------------------------------
    //Highest and Lowest Country Summary
    //--------------------------------------------------------- */

    const extremesSection = body.append("div")
        .attr("class", "variability-extremes");

    extremesSection.append("h3")
        .text("Country Score Extremes");

    const extremes = extremesSection.append("div")
        .attr("class", "variability-extremes-content");

    // Lowest country average
    extremes.append("p")
        .text(
            `Lowest: ${lowestCountries[0].country_name} — ` +
            `${lowestCountries[0].avg_scored_response.toFixed(3)} ` +
            `(${lowestCountries[0].respondent_count.toLocaleString()} respondents)`
        );

    // Highest country average
    extremes.append("p")
        .text(
            `Highest: ${highestCountries[0].country_name} — ` +
            `${highestCountries[0].avg_scored_response.toFixed(3)} ` +
            `(${highestCountries[0].respondent_count.toLocaleString()} respondents)`
        );
    
    overlay.attr("hidden", null);
    document.body.classList.add("comparison-modal-open");

    overlay.select(".comparison-modal-close")
        .node()
        .focus();
}

/** =========================================================
 * closeQuestionVariabilityModal
 * =========================================================
 * Hides the modal and restores keyboard focus to the
 * element that opened it
 */
function closeQuestionVariabilityModal() {

    if (!questionVariabilityModalState.overlay) {
        return;
    }

    questionVariabilityModalState.overlay.attr("hidden", true);

    document.body.classList.remove("comparison-modal-open");

    const previous =
        questionVariabilityModalState.previouslyFocusedElement;

    if (previous && previous.isConnected) {
        previous.focus();
    }
}
