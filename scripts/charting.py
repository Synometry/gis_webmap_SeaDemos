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

screen_dpi = 81.485411140583554376657824933687

def save_fig(filename: str) -> None:
    plt.savefig((config.dir_figures / filename).with_suffix('.svg'))

def _height_from_w(w: float) -> float:
    return w/16*9

def main():
    credit_margins = 0.004
    credit_gap = .15
    w = 8 # desired width, in inches
    y_agg_df = permit_db.table_to_dataframe(agg.y_agg_view)
    # data prep
    y_agg_df['year'] = y_agg_df['year'].dt.year
    fig, _ = plt.subplots(figsize=(w, _height_from_w(w)), dpi=screen_dpi)
    ax = sns.barplot(y_agg_df, x = 'year', y = 'permitcount', color = config.primary_color)
    # Hide every other tick label (keep ticks)
    [lab.set_visible(False) for i, lab in enumerate(ax.get_xticklabels()) if i%2==1]
    fig.suptitle('Permit Count by Year', fontsize=13, weight='bold')
    ax.set_title('counting issued master building permits', fontsize=11, color='gray')
    ax.xaxis.set_label_text('Year')
    ax.yaxis.set_label_text('Count')
    fig.subplots_adjust(bottom=credit_gap)
    fig.text(
        1 - credit_margins, credit_margins, '© Holden Bailey 2026 | Data: Seattle Department of Construction & Inspections',
        ha='right',
        va='bottom',
        fontsize=7
    )
    save_fig('year_agg_count')
    ...

if __name__ == '__main__':
    main()