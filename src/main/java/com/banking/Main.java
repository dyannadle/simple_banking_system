package com.banking;

import com.banking.config.DatabaseConfig;
import com.banking.controller.BankingController;
import com.banking.service.BankingService;
import io.javalin.Javalin;
import io.javalin.http.staticfiles.Location;

public class Main {
    private static final BankingService bankingService = new BankingService();

    public static void main(String[] args) {
        DatabaseConfig.initializeDatabase();

        Javalin app = Javalin.create(config -> {
            config.staticFiles.add("/public", Location.CLASSPATH);
        }).start(7070);

        BankingController controller = new BankingController(bankingService);
        controller.registerRoutes(app);

        System.out.println("Web server started at http://localhost:7070");
    }
}
