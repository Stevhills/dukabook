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
    public Stock saveStock(@RequestBody Stock s) { return stockRepo.save(s); }

    @PostMapping("/sales")
    public Sale saveSale(@RequestBody Sale s) { return saleRepo.save(s); }

    @PostMapping("/debts")
    public MabanjaDebt saveDebt(@RequestBody MabanjaDebt d) { return debtRepo.save(d); }

    @PostMapping("/expenses")
    public Expense saveExpense(@RequestBody Expense e) { return expenseRepo.save(e); }

    @PostMapping("/batches")
    public ProductionBatch saveBatch(@RequestBody ProductionBatch b) { return batchRepo.save(b); }
}
