import { ISourceDependencies } from '../types/ISourceDependencies';
import { ISource } from '../types/ISource';
import { ICollectProductPhotosTask } from '../../data/entities/ITasks/CollectProductPhotos/ICollectProductPhotosTask';
import { IFlowRunner } from '../types/IFlowRunner';
import { ILogger } from '../../data/logger/types/ILogger';
import { IWorkerResult } from '../../data/entities/IResults/IWorkerResult';
import { IExecutionContext } from '../types/IExecutionContext';
import { IDataImag, IDataImagItem } from '../../data/entities/IDataImag';

import CheckSearchResultsStep from '../steps/checks/CheckSearchResultsStep';
import CheckPageSkuStep from '../steps/checks/CheckPageSkuStep';
import SearchGalleryStep from '../steps/searchElements/SearchGalleryStep';
import CollectImgStep from '../steps/collectElements/CollectImgStep';
import CollectDescriptionStep from '../steps/collectElements/CollectDescriptionStep';

import { normalizeSku, IExtractHtmlOptions } from '../../common/helpers';

export default {
  create(deps: ISourceDependencies): ISource<ICollectProductPhotosTask> {
    return new PageImageSourceAsics(deps.flowRunner);
  },
};

class PageImageSourceAsics implements ISource<ICollectProductPhotosTask> {
  constructor(
    private flowRunner: IFlowRunner, // private logger: ILogger,
  ) {}

  supports(task: ICollectProductPhotosTask): boolean {
    return task.metadata.target_website === 'https://www.asics.com/gb/en-gb/search/?q={{sku_prod}}';
  }

  /**
   * Очень жёсткий контроль Akamai: Cloud Computing, Security, Content Delivery (CDN)
   */
  async execute(ctx: IExecutionContext<ICollectProductPhotosTask>): Promise<IWorkerResult> {
    const product = ctx.input.product!;
    const sku = product.sku;

    // const formattedSku = normalizeSku(sku).replace('-', '.');

    ctx.stepParams = new Map([
      [
        CheckSearchResultsStep,
        {
          strategy: 'DefaultSearchResultsStrategy',
          linkSelector: 'div.productTile__root > a',
          emptySelector: 'h1[data-test="no-search-results-message"]',
          emptySelectorText: "We're sorry, there are no results found",
        },
      ],
      [
        CheckPageSkuStep,
        {
          checkUrlPage: true,
          // pageSkuSelector: 'div[data-test="tab-item-details"] > p',
          // formattedSku: formattedSku,
        },
      ],
      [
        SearchGalleryStep,
        {
          gallerySelector: 'div.pos_relative div[data-test="pdp-image-gallery-grid"]',
        },
      ],
      [
        CollectImgStep,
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
    ] as Array<[any, any]>);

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

    const images: IDataImag = {};

    if (ctx.state.images?.length) {
      images[sku] = ctx.state.images as IDataImagItem;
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
