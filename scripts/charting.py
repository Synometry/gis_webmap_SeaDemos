# charting.py
# Holden Bailey 2026
# 
# Functions for turning data into informational graphics

from pathlib import Path

import matplotlib.pyplot as plt
import seaborn as sns
import config
import permit_db
import aggregation_script as agg

def save_fig(filename: str) -> None:
    plt.savefig((config.dir_figures() / filename).with_suffix('.svg'))

def main():
    y_agg_df = permit_db.table_to_dataframe(agg.y_agg_view)
    # data prep
    y_agg_df['year'] = y_agg_df['year'].dt.year
    plt.subplots(figsize=(8, 4.5), dpi=300)
    ax = sns.barplot(y_agg_df, x = 'year', y = 'permitcount')
    # Hide every other tick label (keep ticks)
    [lab.set_visible(False) for i, lab in enumerate(ax.get_xticklabels()) if i%2==1]
    plt.suptitle('Permit Count by Year', fontsize=13, weight='bold')
    ax.set_title('counting issued master building permits', fontsize=11, color='gray')
    save_fig('year_agg_count')
    ...

if __name__ == '__main__':
    main()