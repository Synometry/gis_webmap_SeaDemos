# aggregation_script.py
# Holden Bailey 2026
#
# Script to aggregate permit data by month and year

from io import StringIO
from pathlib import Path
import numpy as np
import requests as re
import pandas as pd
import geopandas as gpd
from sqlalchemy import BigInteger, cast, CheckConstraint, Column, CreateView, String, Table, Integer, Float, func, select, text
from geoalchemy2 import Geography, Geometry
from sqlalchemy.schema import CreateSchema
import sodp_data_script
import tract_data_script
from common import base_from_url, survey_data
from log import log, register
import permit_db
register('Aggregation Script')

## Data Definitions

log('Building table views')

agg_schema_name = 'agg'

m_agg_view_name = 'month_aggregated_view'
p_t = sodp_data_script.permit_table
m_agg_sel = select(
    p_t.c.monthdate.label('month'),
    func.count(p_t.c.permitnum).label('permitcount'),
    func.sum(p_t.c.housingunits).label('housingunits_tot'),
    func.sum(p_t.c.adjestcost).label('adjestcost_tot'),
    (func.sum(p_t.c.adjestcost)/func.sum(p_t.c.housingunits)).label('estcost_pernetunit'),
).group_by(p_t.c.monthdate)

create_m_agg_view = CreateView(m_agg_sel, m_agg_view_name, or_replace=True, schema=agg_schema_name)

m_agg_view = Table(m_agg_view_name, permit_db.metadata, schema=agg_schema_name)

y_agg_view_name = 'year_aggregated_view'
p_t = sodp_data_script.permit_table
y_agg_sel = select(
    func.DATETRUNC(text('year'), p_t.c.monthdate).label('year'),
    func.count(p_t.c.permitnum).label('permitcount'),
    func.sum(p_t.c.housingunits).label('housingunits_tot'),
    func.sum(p_t.c.adjestcost).label('adjestcost_tot'),
    (func.sum(p_t.c.adjestcost)/func.sum(p_t.c.housingunits)).label('estcost_pernetunit'),
).group_by(func.DATETRUNC(text('year'), p_t.c.monthdate))

create_y_agg_view = CreateView(y_agg_sel, y_agg_view_name, or_replace=True, schema=agg_schema_name)

y_agg_view = Table(y_agg_view_name, permit_db.metadata, schema=agg_schema_name)


tract_agg_view_name = 'tract_aggregated_view'
p_t = sodp_data_script.permit_table
t_t = tract_data_script.tract_table
yeardates_cte = select(
    func.DATETRUNC(text('year'), p_t.c.monthdate).label('year')
).distinct().cte('yeardates')
tract_keys_cte = select(
    t_t.c.geoid20,
    yeardates_cte.c.year
).cte('keys')
tract_agg_sel = select(
    tract_keys_cte.c.geoid20.label('tractid'),
    tract_keys_cte.c.year,
    func.count(p_t.c.permitnum).label('permitcount'),
    func.coalesce(func.sum(p_t.c.housingunits), 0).label('housingunits_tot'),
    func.coalesce(func.sum(p_t.c.adjestcost), 0).label('adjestcost_tot'),
    (func.sum(p_t.c.adjestcost)/func.nullif(func.sum(p_t.c.housingunits), 0)).label('estcost_pernetunit'), # Null values occur intentionally
).outerjoin(
    p_t,
    (p_t.c.tractid == tract_keys_cte.c.geoid20) & (func.DATETRUNC(text('year'), p_t.c.monthdate) == tract_keys_cte.c.year)
).group_by(tract_keys_cte.c.geoid20, tract_keys_cte.c.year)

create_tract_agg_view = CreateView(tract_agg_sel, tract_agg_view_name, or_replace=True, schema=agg_schema_name)

tract_agg_view = Table(tract_agg_view_name, permit_db.metadata, schema=agg_schema_name)


cra_agg_view_name = 'cra_aggregated_view'
p_t = sodp_data_script.permit_table
c_t = tract_data_script.cra_table
yeardates_cte = select(
    func.DATETRUNC(text('year'), p_t.c.monthdate).label('year')
).distinct().cte('yeardates')
cra_keys_cte = select(
    c_t.c.geoid20,
    yeardates_cte.c.year
).cte('keys')
cra_agg_sel = select(
    cra_keys_cte.c.geoid20.label('craid'),
    cra_keys_cte.c.year,
    func.count(p_t.c.permitnum).label('permitcount'),
    func.coalesce(func.sum(p_t.c.housingunits), 0).label('housingunits_tot'),
    func.coalesce(func.sum(p_t.c.adjestcost), 0).label('adjestcost_tot'),
    (func.sum(p_t.c.adjestcost)/func.nullif(func.sum(p_t.c.housingunits), 0)).label('estcost_pernetunit'), # Null values occur intentionally
).outerjoin(
    p_t,
    (p_t.c.craid == cra_keys_cte.c.geoid20) & (func.DATETRUNC(text('year'), p_t.c.monthdate) == cra_keys_cte.c.year)
).group_by(cra_keys_cte.c.geoid20, cra_keys_cte.c.year)

create_cra_agg_view = CreateView(cra_agg_sel, cra_agg_view_name, or_replace=True, schema=agg_schema_name)

cra_agg_view = Table(cra_agg_view_name, permit_db.metadata, schema=agg_schema_name)

"""SQL
--By year, by tract
WITH yeardates AS (
    SELECT DISTINCT DATETRUNC(year, month_aggregated_view.[month]) as [year]
    FROM [project_permit_db].[agg].[month_aggregated_view]
),
keys AS (
    SELECT census_tracts.geoid20, yeardates.[year]
    FROM [project_permit_db].[dbo].[census_tracts]
    CROSS JOIN yeardates
)
SELECT
    keys.geoid20 AS id,
    keys.[year] AS yeardate,
    COUNT(seattle_permits.permitnum) AS count,
    COALESCE(SUM(seattle_permits.housingunits), 0) AS housingunits_tot,
    COALESCE(SUM(seattle_permits.adjestcost), 0) AS adjestcost_tot,
    IIF(COUNT(seattle_permits.permitnum) != 0 AND SUM(seattle_permits.housingunits) > 0, SUM(seattle_permits.adjestcost) / SUM(seattle_permits.housingunits), 0) AS cost_per_unit
FROM keys
LEFT JOIN project_permit_db.dbo.seattle_permits
    ON keys.geoid20 = seattle_permits.tractid AND keys.[year] = DATETRUNC(year, seattle_permits.monthdate)
GROUP BY keys.geoid20, keys.[year]
ORDER BY id, yeardate"""

def setup_db_objects():
    log(f'Creating schema \"{agg_schema_name}\"')
    permit_db.create_schema(agg_schema_name, if_not_exists=True)
    views = {
        m_agg_view_name: (create_m_agg_view, m_agg_view),
        y_agg_view_name: (create_y_agg_view, y_agg_view),
        tract_agg_view_name: (create_tract_agg_view, tract_agg_view),
        cra_agg_view_name: (create_cra_agg_view, cra_agg_view),
    }
    for k, v in views.items():
        log(f'Creating view \"{k}\"')
        permit_db.execute(v[0])
        log(f'Preview of view:')
        log(permit_db.table_to_dataframe(v[1]).head(3))

if __name__ == '__main__':
    setup_db_objects()