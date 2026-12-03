-----------------------------------------------
K-MEANS: 50-item versus five-trait clustering
-----------------------------------------------
Purpose: Compare K-means groupings and cluster separation using (a) 50 questionnaire-item responses and (b) five aggregate Big Five trait scores;
inspect elbow/silhouette results and a PCA analysis. The notebook also contains an additional five-trait experiment using the separate IPIP300-SCORES.csv dataset.

SETUP

From Python , install and run Jupyter:

python -m pip install numpy pandas scipy scikit-learn matplotlib notebook 
jupyter notebook 'kmeans_analysis.ipynb'


Before running place these inputs in Clustering/dataset/ (the notebook references these exact relative paths)
- respondent_full.csv - respondent questionnaire-item values  (See SQL Exports)
- respondent_scores.csv - five respondent-level Big Five scores
- IPIP300_Score.csv - separate dataset used in the notebook's final experiment. This dataset must be separately obtained:
https://www.kaggle.com/datasets/edersoncorbari/ipip-neo-big-five-personality-300-item-version

Run all notebook cells in order from the Clustering directory. The final experiment using IPIP300 data
is independent of the primary Big Five comparison but will fail if its input is absent. The notebooks are
supplied as research code, not as a one-command rebuild of the published visualization.


