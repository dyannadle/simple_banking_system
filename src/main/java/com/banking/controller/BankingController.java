package com.banking.controller;

import com.banking.model.Account;
import com.banking.model.Transaction;
import com.banking.service.BankingService;
import io.javalin.Javalin;
import io.javalin.http.Context;
import io.javalin.http.HttpStatus;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

record CreateAccountRequest(String name, String initialBalance, String pin) {
}

record AuthRequest(String pin) {
}

record TransactionRequest(String pin, String amount) {
}

public class BankingController {
    private final BankingService bankingService;

    public BankingController(BankingService bankingService) {
        this.bankingService = bankingService;
    }

    public void registerRoutes(Javalin app) {
        app.post("/api/accounts", this::createAccount);
        app.post("/api/accounts/{id}/auth", this::authenticate);
        app.post("/api/accounts/{id}/deposit", this::deposit);
        app.post("/api/accounts/{id}/withdraw", this::withdraw);
        app.get("/api/accounts/{id}/balance", this::checkBalance);
        app.get("/api/accounts/{id}/history", this::getHistory);
    }

    private void createAccount(Context ctx) {
        try {
            CreateAccountRequest body = ctx.bodyAsClass(CreateAccountRequest.class);
            String name = body.name();
            BigDecimal initialBalance = new BigDecimal(body.initialBalance());
            String pin = body.pin();

            int id = bankingService.createAccount(name, initialBalance, pin);
            ctx.status(HttpStatus.CREATED).json(Map.of("message", "Account created successfully", "id", id));
        } catch (Exception e) {
            ctx.status(HttpStatus.BAD_REQUEST).json(Map.of("error", e.getMessage()));
        }
    }

    private void authenticate(Context ctx) {
        try {
            int id = Integer.parseInt(ctx.pathParam("id"));
            AuthRequest body = ctx.bodyAsClass(AuthRequest.class);
            String pin = body.pin();

            if (bankingService.authenticate(id, pin)) {
                ctx.status(HttpStatus.OK).json(Map.of("message", "Authenticated successfully"));
            } else {
                ctx.status(HttpStatus.UNAUTHORIZED).json(Map.of("error", "Invalid PIN or Account Number"));
            }
        } catch (Exception e) {
            ctx.status(HttpStatus.BAD_REQUEST).json(Map.of("error", e.getMessage()));
        }
    }

    private void deposit(Context ctx) {
        try {
            int id = Integer.parseInt(ctx.pathParam("id"));
            TransactionRequest body = ctx.bodyAsClass(TransactionRequest.class);
            String pin = body.pin();
            BigDecimal amount = new BigDecimal(body.amount());

            if (!bankingService.authenticate(id, pin)) {
                ctx.status(HttpStatus.UNAUTHORIZED).json(Map.of("error", "Invalid PIN or Account Number"));
                return;
            }

            bankingService.deposit(id, amount);
            ctx.status(HttpStatus.OK).json(Map.of("message", "Deposit successful"));
        } catch (Exception e) {
            ctx.status(HttpStatus.BAD_REQUEST).json(Map.of("error", e.getMessage()));
        }
    }

    private void withdraw(Context ctx) {
        try {
            int id = Integer.parseInt(ctx.pathParam("id"));
            TransactionRequest body = ctx.bodyAsClass(TransactionRequest.class);
            String pin = body.pin();
            BigDecimal amount = new BigDecimal(body.amount());

            if (!bankingService.authenticate(id, pin)) {
                ctx.status(HttpStatus.UNAUTHORIZED).json(Map.of("error", "Invalid PIN or Account Number"));
                return;
            }

            bankingService.withdraw(id, amount);
            ctx.status(HttpStatus.OK).json(Map.of("message", "Withdrawal successful"));
        } catch (Exception e) {
            ctx.status(HttpStatus.BAD_REQUEST).json(Map.of("error", e.getMessage()));
        }
    }

    private void checkBalance(Context ctx) {
        try {
            int id = Integer.parseInt(ctx.pathParam("id"));
            String pin = ctx.queryParam("pin");

            if (!bankingService.authenticate(id, pin)) {
                ctx.status(HttpStatus.UNAUTHORIZED).json(Map.of("error", "Invalid PIN or Account Number"));
                return;
            }

            Account account = bankingService.getAccount(id);
            ctx.status(HttpStatus.OK).json(Map.of(
                    "accountHolderName", account.getAccountHolderName(),
                    "balance", account.getBalance()));
        } catch (Exception e) {
            ctx.status(HttpStatus.BAD_REQUEST).json(Map.of("error", e.getMessage()));
        }
    }

    private void getHistory(Context ctx) {
        try {
            int id = Integer.parseInt(ctx.pathParam("id"));
            String pin = ctx.queryParam("pin");

            if (!bankingService.authenticate(id, pin)) {
                ctx.status(HttpStatus.UNAUTHORIZED).json(Map.of("error", "Invalid PIN or Account Number"));
                return;
            }

            List<Transaction> transactions = bankingService.getTransactionHistory(id);
            ctx.status(HttpStatus.OK).json(transactions);
        } catch (Exception e) {
            ctx.status(HttpStatus.BAD_REQUEST).json(Map.of("error", e.getMessage()));
        }
    }
}
