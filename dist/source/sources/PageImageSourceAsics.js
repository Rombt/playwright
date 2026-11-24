"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const CheckSearchResultsStep_1 = __importDefault(require("../steps/checks/CheckSearchResultsStep"));
const CheckPageSkuStep_1 = __importDefault(require("../steps/checks/CheckPageSkuStep"));
const SearchGalleryStep_1 = __importDefault(require("../steps/searchElements/SearchGalleryStep"));
const CollectImgStep_1 = __importDefault(require("../steps/collectElements/CollectImgStep"));
exports.default = {
    create(deps) {
        return new PageImageSourceAsics(deps.flowRunner);
    },
};
class PageImageSourceAsics {
    flowRunner;
    constructor(flowRunner) {
        this.flowRunner = flowRunner;
    }
    supports(task) {
        return task.metadata.target_website === 'https://www.asics.com/gb/en-gb/search/?q={{sku_prod}}';
    }
    /**
     * Очень жёсткий контроль Akamai: Cloud Computing, Security, Content Delivery (CDN)
     */
    async execute(ctx) {
        const product = ctx.input.product;
        const sku = product.sku;
        // const formattedSku = normalizeSku(sku).replace('-', '.');
        ctx.stepParams = new Map([
            [
                CheckSearchResultsStep_1.default,
                {
                    strategy: 'DefaultSearchResultsStrategy',
                    linkSelector: 'div.productTile__root > a',
                    emptySelector: 'h1[data-test="no-search-results-message"]',
                    emptySelectorText: "We're sorry, there are no results found",
                },
            ],
            [
                CheckPageSkuStep_1.default,
                {
                    checkUrlPage: true,
                    // pageSkuSelector: 'div[data-test="tab-item-details"] > p',
                    // formattedSku: formattedSku,
                },
            ],
            [
                SearchGalleryStep_1.default,
                {
                    gallerySelector: 'div.pos_relative div[data-test="pdp-image-gallery-grid"]',
                },
            ],
            [
                CollectImgStep_1.default,
                {
                    strategy: 'DefaultCollectImagesStrategy',
                    stopProcessing: true,
                },
            ],
            // [
            //   CollectDescriptionStep,
            //   {
            //     containers: ['#desc > div > div.field-product-desc__item.field__item'],
            //     removeSelectors: ['h2', '#desc > div > div.field-product-desc__item.field__item > div'],
            //     expand: false,
            //     separator: '\n',
            //   } satisfies IExtractHtmlOptions,
            // ],
            // ['*', { retry: 2 }], // глобальный fallback
        ]);
        const startStep = ctx.stepFactory.create('OpenSearchPageStep');
        await this.flowRunner.run(startStep, ctx);
        ctx.logger?.debug('Processing of the PageImageSourceAsics is finished', {
            component: 'PageImageSourceAsics',
            method: 'execute()',
            action: 'await this.flowRunner.run(startStep, ctx)',
            data: {
                ctx: ctx,
            },
        });
        const images = {};
        if (ctx.state.images?.length) {
            images[sku] = ctx.state.images;
            images[sku].idProduct = product.id_product;
        }
        return {
            data: {
                images,
                html: ctx.state.html,
            },
            errors: ctx.errors,
        };
    }
}
