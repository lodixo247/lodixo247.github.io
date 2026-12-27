import shutil
import tempfile
import unittest
from pathlib import Path

from shadhin_hr_agent.brain import Brain, detect_language
from shadhin_hr_agent.core import Master
from shadhin_hr_agent.invoice import amount_in_words, generate_invoice
from shadhin_hr_agent.sample import make_sample


class AgentTest(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.master_path = self.dir / "master.xlsx"
        make_sample(self.master_path)
        self.brain = Brain(self.master_path, self.dir / "output")

    def tearDown(self):
        shutil.rmtree(self.dir, ignore_errors=True)

    def test_layout_and_totals(self):
        m = Master.load(self.master_path)
        self.assertEqual(len(m.partners), 3)
        self.assertEqual(len(m.periods), 3)
        s = m.summary()
        self.assertEqual(s["total_due"], 40000 + 30000 + 50000)  # demo 40k + example 30k+50k
        self.assertEqual(s["top_due"][0]["name"], "Example Records")

    def test_language_detect(self):
        self.assertEqual(detect_language("What is the total due?"), "en")
        self.assertEqual(detect_language("মোট বকেয়া কত?"), "bn")
        self.assertEqual(detect_language("total due koto bolo"), "banglish")

    def test_chat_trilingual(self):
        self.assertIn("TOTAL DUE", self.brain.chat("total due koto?")["reply"])
        self.assertIn("Demo Music Station", self.brain.chat("Demo Music Station er due koto?")["reply"])
        self.assertIn("Tk", self.brain.chat("মোট বকেয়া কত?")["reply"])

    def test_invoice_files(self):
        inv = generate_invoice(Master.load(self.master_path), "Example Records", self.dir / "output")
        self.assertEqual(inv["total_due"], 80000)
        self.assertTrue(Path(inv["pdf"]).read_bytes().startswith(b"%PDF"))
        self.assertTrue(Path(inv["xlsx"]).exists())
        self.assertEqual(amount_in_words(125000), "One Lakh Twenty Five Thousand Taka Only")

    def test_edit_with_confirm_backup_audit(self):
        # explicit command updates the sheet directly (backup + audit)
        r1 = self.brain.chat("Example Records ke Oct'26 to Nov'26 period e Tk 60000 paid mark koro", "s1")
        self.assertIn("Hoye geche", r1["reply"])
        m = Master.load(self.master_path)
        t = m.partner_totals(m.find_partners("Example Records")[0])
        self.assertEqual(t["total_due"], 30000)
        self.assertTrue(list((self.dir / "backups").glob("*.xlsx")))
        self.assertTrue((self.dir / "audit-log.jsonl").exists())

    def test_add_partner_and_period(self):
        m = Master.load(self.master_path)
        m.add_partner("New Test Partner", "2026-12-01")
        m2 = Master.load(self.master_path)
        self.assertEqual(len(m2.partners), 4)
        m2.add_period("Dec'26 to Jan'27")
        m3 = Master.load(self.master_path)
        self.assertEqual(len(m3.periods), 4)
        self.assertEqual(m3.periods[-1].name, "Dec'26 to Jan'27")
        # new period is editable and due formula flows into totals
        m3.set_period_field("New Test Partner", "Dec'26 to Jan'27", "bill", 12345)
        m4 = Master.load(self.master_path)
        t = m4.partner_totals(m4.find_partners("New Test Partner")[0])
        self.assertEqual(t["total_due"], 12345)


if __name__ == "__main__":
    unittest.main()

class IntentRegressionTest(unittest.TestCase):
    def setUp(self):
        self.dir = Path(tempfile.mkdtemp())
        self.master_path = self.dir / "master.xlsx"
        make_sample(self.master_path)
        self.brain = Brain(self.master_path, self.dir / "output")

    def test_last_month_payment_is_read_not_write(self):
        r = self.brain.chat("Demo Music Station er last month payment koto silo?")
        self.assertIn("last period", r["reply"])
        self.assertFalse(r["pending_confirmation"])

    def test_greeting_names_chhayful(self):
        self.assertIn("Chhayful", self.brain.chat("hello")["reply"])

    def test_generic_word_never_picks_random_partner(self):
        r = self.brain.chat("music partner der due koto?")
        self.assertNotIn("Demo Music Station (Sl", r["reply"])
