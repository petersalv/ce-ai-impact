"""Household income, public debt, the nine technology cases and the country ranking."""
import sys
from .calculate import ROOT, generate
from .prepare import prepare
sys.path.insert(0, str(ROOT/'Tools'))
from labels import A, countries

prepare(A, countries, generate(A, countries))
