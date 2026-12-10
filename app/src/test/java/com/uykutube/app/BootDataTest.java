package com.uykutube.app;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;

import org.json.JSONObject;
import org.junit.Test;

public class BootDataTest {

    @Test
    public void tumAlanlarSayfayaTasinir() throws Exception {
        JSONObject o = new JSONObject(BootData.json(true, true,
                "[\"adSlots\",\"adPods\"]", "[\"uboAnahtar\"]", true, "telefon"));
        assertTrue(o.getBoolean("tv"));
        assertTrue(o.getBoolean("cap"));
        assertEquals(2, o.getJSONArray("adKeys").length());
        assertEquals("adPods", o.getJSONArray("adKeys").getString(1));
        assertEquals("uboAnahtar", o.getJSONArray("ubo").getString(0));
        assertTrue(o.getBoolean("hold"));
        assertEquals("telefon", o.getString("owner"));
    }

    @Test
    public void veriYokkenAlanlarBosGecer() throws Exception {
        JSONObject o = new JSONObject(BootData.json(false, false, null, "", false, null));
        assertFalse(o.getBoolean("tv"));
        assertFalse(o.getBoolean("cap"));
        assertTrue(o.isNull("adKeys"));
        assertTrue(o.isNull("ubo"));
        assertFalse(o.getBoolean("hold"));
    }

    // bozuk anahtar metni bütün açılış verisini düşürmemeli (TV bayrağı, duraklatma yine gitsin)
    @Test
    public void bozukAnahtarMetniDigerAlanlariDusurmez() throws Exception {
        JSONObject o = new JSONObject(BootData.json(true, false, "[bozuk", "{\"dizi\":0}", true, "zamanlayıcı"));
        assertTrue(o.getBoolean("tv"));
        assertTrue(o.isNull("adKeys"));
        assertTrue(o.isNull("ubo"));
        assertTrue(o.getBoolean("hold"));
        assertEquals("zamanlayıcı", o.getString("owner"));
    }

    @Test
    public void sahipMetniGuvenleKacislanir() throws Exception {
        String owner = "a\"b</script>\n\\c";
        JSONObject o = new JSONObject(BootData.json(false, false, null, null, true, owner));
        assertEquals(owner, o.getString("owner"));
    }
}
