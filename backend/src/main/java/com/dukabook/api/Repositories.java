package com.dukabook.api;

import org.springframework.data.jpa.repository.JpaRepository;

interface StockRepository extends JpaRepository<Stock, Long> {}
interface SaleRepository extends JpaRepository<Sale, Long> {}
interface DebtRepository extends JpaRepository<MabanjaDebt, Long> {}
interface ExpenseRepository extends JpaRepository<Expense, Long> {}
interface BatchRepository extends JpaRepository<ProductionBatch, Long> {}
interface RegisteredShopRepository extends JpaRepository<RegisteredShop, Long> {}
