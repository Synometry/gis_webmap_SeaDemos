# charting.py
# Holden Bailey 2026
# 
# Functions for turning data into informational graphics

from pathlib import Path

import matplotlib.pyplot as plt
from matplotlib.dates import DateFormatter
from matplotlib.text import Text
from matplotlib.ticker import Formatter, FuncFormatter, StrMethodFormatter
import pandas as pd
import seaborn as sns
import config
from log import log
import permit_db
import aggregation_script as agg

def save_fig(filename: str) -> None:
    plt.savefig((config.dir_figures / filename).with_suffix('.png'))

def _height_from_w(w: float) -> float:
    return w/16*9

def main():
    credit_margins = 0.004
    credit_gap = .15
    def credit_str_builder(*creds: str) -> str:
        return ' | '.join(['© Holden Bailey 2026'] + [*creds])
    
    w = 8 # desired width, in inches
    y_agg_df = permit_db.table_to_dataframe(agg.y_agg_view)
    # data prep
    y_agg_df['year'] = y_agg_df['year'].dt.year
    fig, ax = plt.subplots(figsize=(w, _height_from_w(w)), dpi=config.screen_dpi * 2)
    ax.xaxis.set_label_text('Year')
    fig.subplots_adjust(bottom=credit_gap)
    credit_text = fig.text(
        1 - credit_margins, credit_margins, credit_str_builder(),
        ha='right',
        va='bottom',
        fontsize=7
    )
    def y_agg_plot(title:str, subtitle:str, y_col:str, y_label:str, y_fmt:Formatter, credit_strs:list[str], output_name:str) -> None:
        sns.barplot(y_agg_df, x = 'year', y = y_col, color = config.primary_color, saturation=1)
        ax.yaxis.set_major_formatter(y_fmt)
        # Hide every other tick label (keep ticks)
        [lab.set_visible(False) for i, lab in enumerate(ax.get_xticklabels()) if i%2==1]
        fig.suptitle(title, fontsize=13, weight='bold')
        ax.set_title(subtitle, fontsize=11, color='gray')
        ax.yaxis.set_label_text(y_label)
        credit_text.set_text(credit_str_builder(*credit_strs))
        save_fig(output_name)
        plt.cla()

    comma_int_strfmt = StrMethodFormatter('{x:,.0f}')
    y_agg_plot(
        'Permit Count by Year',
        'counting issued master building permits with intention to change housing units',
        'permitcount',
        'Count',
        comma_int_strfmt,
        ['Permits: Seattle Department of Construction & Inspections'],
        'year_agg_count'
    )
    y_agg_plot(
        'Net Housing Unit Gain by Year',
        '',
        'housingunits_tot',
        'Total Units',
        comma_int_strfmt,
        ['Permits: Seattle Department of Construction & Inspections'],
        'year_agg_units'
    )
    curr_billions = FuncFormatter(lambda n, pos: f'${(n/1000000000):,g}' + ('B' if n != 0 else ''))
    y_agg_plot(
        'Total Est. Cost of Permitted Work by Year',
        'in January, 2026 dollars',
        'adjestcost_tot',
        'Total Estimated Cost',
        curr_billions,
        ['Permits: Seattle Department of Construction & Inspections',
         'Monthly CPI: Bureau of Labor Statistics'],
        'year_agg_cost'
    )
    curr_thousands = FuncFormatter(lambda n, pos: f'${(n//1000):,g}' + ('k' if n != 0 else ''))
    y_agg_plot(
        'Est. Cost per Unit Gain by Year',
        'in January, 2026 dollars / Housing Unit',
        'estcost_pernetunit',
        'Cost / Unit',
        curr_thousands,
        ['Permits: Seattle Department of Construction & Inspections',
         'Monthly CPI: Bureau of Labor Statistics'],
        'year_agg_costperunit'
    )
    
    # Monthly Aggregates
    m_agg_df = permit_db.table_to_dataframe(agg.m_agg_view).sort_values('month')
    # data prep
    proj_row = m_agg_df.iloc[[-1]] # projecting data out one row at the end, so that the resulting figure isn't hiding the last row of data
    proj_row['month'] = proj_row['month'] + pd.Timedelta(days=proj_row['month'].dt.days_in_month.iloc[0])
    bar_display_data = pd.concat([m_agg_df, proj_row], ignore_index=True)
    ax.margins(x=0.001)
    ax.xaxis.set_major_formatter(DateFormatter('%Y'))
    yrs = m_agg_df.loc[(m_agg_df['month'].dt.month == 1), 'month']
    lbl = yrs.dt.strftime('%Y')
    lbl = [l if i%2==0 else '' for i, l in enumerate(lbl)]
    plt.xticks(yrs, lbl)
    ax.xaxis.set_label_text('Year') # still labeling by year
    
    def m_agg_plot(title:str, subtitle:str, y_col:pd.Series, y_label:str, y_fmt:Formatter, credit_strs:list[str], output_name:str) -> None:
        fig.suptitle(title, fontsize=13, weight='bold')
        ax.set_title(subtitle, fontsize=11, color='gray')
        ax.yaxis.set_label_text(y_label)
        ax.yaxis.set_major_formatter(y_fmt)
        credit_text.set_text(credit_str_builder(*credit_strs))
        data_shape = ax.fill_between(bar_display_data['month'], 0, y_col, step='post', color=config.primary_color, linewidth=0)
        ax.relim(True)
        ax.set_ylim(0)
        save_fig(output_name)
        data_shape.remove()
        ax.autoscale(True)
    
    m_agg_plot(
        'Permit Count by Month',
        'counting issued master building permits with intention to change housing units',
        bar_display_data['permitcount'],
        'Count',
        comma_int_strfmt,
        ['Permits: Seattle Department of Construction & Inspections'],
        'month_agg_count'
    )
    m_agg_plot(
        'Net Housing Unit Gain by Month',
        '',
        bar_display_data['housingunits_tot'],
        'Total Units',
        comma_int_strfmt,
        ['Permits: Seattle Department of Construction & Inspections'],
        'month_agg_units'
    )
    curr_millions = FuncFormatter(lambda n, pos: f'${(n/1000000):,g}' + ('M' if n != 0 else ''))
    m_agg_plot(
        'Total Est. Cost of Permitted Work by Month',
        'in January, 2026 dollars',
        bar_display_data['adjestcost_tot'],
        'Total Estimated Cost',
        curr_millions,
        ['Permits: Seattle Department of Construction & Inspections',
         'Monthly CPI: Bureau of Labor Statistics'],
        'month_agg_cost'
    )
    m_agg_plot(
        'Est. Cost per Unit Gain by Month',
        'in January, 2026 dollars / Net Housing Unit',
        bar_display_data['estcost_pernetunit'],
        'Cost / Unit',
        curr_thousands,
        ['Permits: Seattle Department of Construction & Inspections',
         'Monthly CPI: Bureau of Labor Statistics'],
        'month_agg_costperunit'
    )

if __name__ == '__main__':
    main()