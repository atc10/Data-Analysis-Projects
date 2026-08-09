# Yahtzee Arena Simulation

This project compares four different strategies for playing Yahtzee using Rockwell Arena simulation software.
Each strategy is implemented as a separate `.doe` model so they can be run and compared independently.

## Strategies (1-4)

    1) Random Category Selection (Yahtzee_Random_Selection.doe)
    2) Prioritize Upper Section  (Yahtzee_Prioritize_Upper.doe)
    3) Prioritize Lower Section  (Yahtzee_Prioritize_Lower.doe)
    4) Prioritize Yahtzee        (Yahtzee_Prioritize_Yahtzee.doe)

## Analysis

After running each strategy, the data (Game Scores, Number of Yahtzees, and Number of Upper Section Bonuses achieved) added to Record modules was extracted from the auto-generated excel report and exported to a .csv file for further analysis using a Python Notebook. 

    - Python Notebook (analysis.ipynb)
    - Extracted data (yahtzee_scores.csv) - 1000 replications of each strategy