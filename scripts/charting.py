# charting.py
# Holden Bailey 2026
# 
# Functions for turning data into informational graphics

import matplotlib.pyplot as plt
import seaborn as sns
import permit_db
import aggregation_script as agg

def main():
    y_agg_df = permit_db.table_to_dataframe(agg.y_agg_view)
    # data prep
    y_agg_df['year'] = y_agg_df['year'].dt.year
    plt.subplots(figsize=(8, 4.5), dpi=300)
    ax = sns.barplot(y_agg_df, x = 'year', y = 'permitcount')
    [lab.set_visible(False) for i, lab in enumerate(ax.get_xticklabels()) if i%2==1]
    plt.savefig('fig.svg')
    ...

if __name__ == '__main__':
    main()