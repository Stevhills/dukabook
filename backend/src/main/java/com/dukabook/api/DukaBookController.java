package com.dukabook.api;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api")
@CrossOrigin(origins = "*")
public class DukaBookController {

    @Autowired private StockRepository stockRepo;
    @Autowired private SaleRepository saleRepo;
    @Autowired private DebtRepository debtRepo;
    @Autowired private ExpenseRepository expenseRepo;
    @Autowired private BatchRepository batchRepo;
    @Autowired private RegisteredShopRepository shopRepo;

    @GetMapping("/all")
    public Map<String, Object> loadAllShopData() {
        Map<String, Object> data = new HashMap<>();
        data.put("stocks", stockRepo.findAll());
        data.put("sales", saleRepo.findAll());
        data.put("debts", debtRepo.findAll());
        data.put("expenses", expenseRepo.findAll());
        data.put("batches", batchRepo.findAll());
        return data;
    }

    @PostMapping("/stocks")
    public Stock saveStock(@RequestBody Stock s) {
        return stockRepo.save(s);
    }

    @PostMapping("/sales")
    public Sale saveSale(@RequestBody Sale s) {
        return saleRepo.save(s);
    }

    @PostMapping("/debts")
    public MabanjaDebt saveDebt(@RequestBody MabanjaDebt d) {
        return debtRepo.save(d);
    }

    @PostMapping("/expenses")
    public Expense saveExpense(@RequestBody Expense e) {
        return expenseRepo.save(e);
    }

    @PostMapping("/batches")
    public ProductionBatch saveBatch(@RequestBody ProductionBatch b) {
        return batchRepo.save(b);
    }

    @PostMapping("/register-shop")
    public RegisteredShop registerShop(@RequestBody RegisteredShop incoming) {
        String cleanIncomingPhone = (incoming.ownerPhone != null) ? incoming.ownerPhone.replaceAll("[^0-9]", "") : "";
        if (cleanIncomingPhone.length() > 9) {
            cleanIncomingPhone = cleanIncomingPhone.substring(cleanIncomingPhone.length() - 9);
        }
        String cleanIncomingShop = (incoming.businessName != null) ? incoming.businessName.toLowerCase().replaceAll("[^a-z0-9]", "") : "";

        List<RegisteredShop> existing = shopRepo.findAll();
        for (RegisteredShop s : existing) {
            String cleanSavedPhone = (s.ownerPhone != null) ? s.ownerPhone.replaceAll("[^0-9]", "") : "";
            if (cleanSavedPhone.length() > 9) {
                cleanSavedPhone = cleanSavedPhone.substring(cleanSavedPhone.length() - 9);
            }
            String cleanSavedShop = (s.businessName != null) ? s.businessName.toLowerCase().replaceAll("[^a-z0-9]", "") : "";

            if (!cleanIncomingPhone.isEmpty() && cleanIncomingPhone.equals(cleanSavedPhone) && cleanIncomingShop.equals(cleanSavedShop)) {
                s.ownerName = incoming.ownerName;
                s.businessName = incoming.businessName;
                s.ownerPhone = incoming.ownerPhone;
                s.appVersion = incoming.appVersion;
                s.lastActive = incoming.lastActive;
                if (incoming.fullBackupJson != null && !incoming.fullBackupJson.isEmpty()) {
                    s.fullBackupJson = incoming.fullBackupJson;
                }
                return shopRepo.save(s);
            }
        }
        return shopRepo.save(incoming);
    }

    @GetMapping("/shop/{phone}")
    public List<RegisteredShop> getShopByPhone(@PathVariable("phone") String phone) {
        String cleanInput = phone.replaceAll("[^0-9]", "");
        if (cleanInput.length() > 9) {
            cleanInput = cleanInput.substring(cleanInput.length() - 9);
        }
        List<RegisteredShop> matches = new ArrayList<>();
        List<RegisteredShop> existing = shopRepo.findAll();
        for (RegisteredShop s : existing) {
            String savedPhone = (s.ownerPhone != null) ? s.ownerPhone.replaceAll("[^0-9]", "") : "";
            if (savedPhone.length() > 9) {
                savedPhone = savedPhone.substring(savedPhone.length() - 9);
            }
            boolean matchesColumn = !cleanInput.isEmpty() && cleanInput.equals(savedPhone);
            boolean matchesBackup = !cleanInput.isEmpty() && s.fullBackupJson != null && s.fullBackupJson.contains(cleanInput);
            if (matchesColumn || matchesBackup) {
                matches.add(s);
            }
        }
        return matches;
    }

    @GetMapping("/admin/shops/{secretKey}")
    public void getAdminShopList(@PathVariable("secretKey") String secretKey, jakarta.servlet.http.HttpServletResponse response) throws Exception {
        response.setContentType("application/json");
        if ("Hillario 242324233".equals(secretKey)) {
            List<RegisteredShop> allShops = shopRepo.findAll();
            com.fasterxml.jackson.databind.ObjectMapper mapper = new com.fasterxml.jackson.databind.ObjectMapper();
            response.getWriter().write(mapper.writeValueAsString(allShops));
        } else {
            response.setStatus(403);
            response.getWriter().write("{\"error\":\"Wrong password\"}");
        }
    }
}
