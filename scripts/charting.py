# charting.py
# Holden Bailey 2026
# 
# Functions for turning data into informational graphics

import permit_db
import aggregation_script as agg

def main():
    y_agg_df = permit_db.table_to_dataframe(agg.y_agg_view)

    ...

if __name__ == '__main__':
    main()