import io
import unittest
from unittest.mock import patch
from zipfile import ZipFile
from scripts import refresh as r

def zipped(price='Current Prices',val=500000):
    stream=io.BytesIO()
    with ZipFile(stream,'w') as z:
        z.writestr('36100699.csv','VECTOR,Prices,Estimates,GEO,SCALAR_FACTOR,UOM,TERMINATED,STATUS,REF_DATE,VALUE\n'
                   +f'v1592185792,{price},Gross domestic product at market prices,Canada,millions,Dollars,,,1981,{val}')
    return stream.getvalue()


class TestSource(unittest.TestCase):
    def test_invalid_units_or_values(self):
        for test in [zipped('Chained'),zipped(val=-100)]:
            with self.assertRaises(ValueError):
                r.parse(test)

    def test_revisions(self):
        page=b'[{"productId":36100699,"releaseTime":"2026-11-30T13:30:00Z","cubeEndDate":"1981-01-01T05:00:00Z"}]'
        with patch.object(r,'fetch',side_effect=[page,zipped(),page,zipped(),page,zipped(val=500001)]):
            first=r.collect({})
            self.assertEqual(first,r.collect(first))
            update=r.collect(first)
            self.assertEqual(len(update['releases']),2)
            self.assertEqual(update['releases'][0]['millions']['1981'],500000)
