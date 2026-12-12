package com.dukabook.api;

import jakarta.persistence.*;

@Entity
@Table(name = "stocks")
class Stock {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public String category;
    public String name;
    public Double qty;
    public Integer cost;
    public Integer price;
}

@Entity
@Table(name = "sales")
class Sale {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public String name;
    public Double qty;
    public Integer amount;
    public Integer cost;
    public String method;
    @Column(name = "recorded_at")
    public String recordedAt;
}

@Entity
@Table(name = "mabanja_debts")
class MabanjaDebt {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(name = "customer_name")
    public String customerName;
    public String phone;
    public String items;
    public Integer amount;
    @Column(name = "recorded_at")
    public String recordedAt;
}

@Entity
@Table(name = "expenses")
class Expense {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    public String reason;
    public Integer amount;
    @Column(name = "recorded_at")
    public String recordedAt;
}

@Entity
@Table(name = "production_batches")
class ProductionBatch {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @Column(name = "product_name")
    public String productName;
    @Column(name = "target_qty")
    public Integer targetQty;
    @Column(name = "total_spent")
    public Integer totalSpent;
    @Column(name = "planned_steps", columnDefinition = "TEXT")
    public String plannedSteps;
    @Column(name = "completed_steps", columnDefinition = "TEXT")
    public String completedSteps;
    @Column(name = "started_at")
    public String startedAt;
}
@Entity
@Table(name = "registered_shops")
class RegisteredShop {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;

    @Column(name = "owner_name")
    public String ownerName;

    @Column(name = "business_name")
    public String businessName;

    @Column(name = "owner_phone")
    public String ownerPhone;

    @Column(name = "app_version")
    public String appVersion;

    @Column(name = "last_active")
    public String lastActive;

    @Column(name = "full_backup_json", columnDefinition = "LONGTEXT")
    public String fullBackupJson;
}
